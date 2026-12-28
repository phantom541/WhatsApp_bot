import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { mkdir, rename } from 'node:fs/promises';
import { config } from './config.js';
import { handleMessage } from './handlers/commands.js';
import { updateDatabase } from './lib/database.js';
import { expireWorld } from './lib/world-events.js';

const logger = pino({ level: 'silent' });
let currentSocket;
let reconnectTimer;
let worldMaintenanceTimer;
let pairingPhone = String(process.env.PAIRING_PHONE || '').replace(/\D/g, '');
let usingFreshPairingAuth = false;

process.on('uncaughtException', error => {
  // Baileys can throw a bad-request while handling an incoming message retry
  // (for example, during assertSessions). Recover only this known socket error.
  if (error?.message === 'bad-request' && (error?.data === 400 || error?.output?.statusCode === 500)) {
    console.error('Baileys hit a message-session retry error (bad-request). Restarting the WhatsApp connection safely.');
    const failedSocket = currentSocket;
    currentSocket = undefined;
    try { failedSocket?.ws?.close(); } catch { /* Socket already closed */ }
    if (worldMaintenanceTimer) {
      clearInterval(worldMaintenanceTimer);
      worldMaintenanceTimer = undefined;
    }
    scheduleReconnect();
    return;
  }

  console.error('Fatal uncaught error; stopping to avoid running in an unsafe state:', error);
  process.exit(1);
});

async function getPairingPhone() {
  if (!pairingPhone) {
    if (!stdin.isTTY) {
      throw new Error('Set PAIRING_PHONE to your WhatsApp number in international format (digits only) for initial pairing.');
    }
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      pairingPhone = (await rl.question('WhatsApp number to link (country code, no +): ')).replace(/\D/g, '');
    } finally {
      rl.close();
    }
  }
  if (!/^\d{8,15}$/.test(pairingPhone)) {
    throw new Error('PAIRING_PHONE must contain 8 to 15 digits, including country code.');
  }
  return pairingPhone;
}

function statusCode(error) {
  return error?.output?.statusCode ?? null;
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  console.log('Reconnecting in 3 seconds...');
  reconnectTimer = setTimeout(() => {
    reconnectTimer = undefined;
    start().catch(error => {
      console.error('Reconnect failed:', error);
      scheduleReconnect();
    });
  }, 3000);
}

function startWorldMaintenance(sock) {
  if (worldMaintenanceTimer) return;
  worldMaintenanceTimer = setInterval(async () => {
    if (currentSocket !== sock) return;
    try {
      const events = await updateDatabase(db => {
        const events = expireWorld(db);
        const tournament = db.activeTournament;
        if (tournament?.status === 'registration' && tournament.registrationEndsAt <= Date.now()) {
          tournament.status = 'closed';
          const groups = Object.keys(db.worldEvents?.knownGroups || {});
          for (const group of groups) events.push({ group, text: '🏁 Tournament registration for *' + tournament.name + '* is now closed. Participants: ' + tournament.participants.length + '/' + tournament.maxParticipants + '. Use !tournament status for details.' });
        }
        return events;
      });
      for (const event of events) {
        if (event.group?.endsWith('@g.us')) {
          await sock.sendMessage(event.group, { text: event.text });
        }
      }
    } catch (error) {
      console.error('Group world-event maintenance failed:', error?.message || error);
    }
  }, 15000);
  worldMaintenanceTimer.unref?.();
}

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDirectory);
  // Once linked, saved credentials are reused. A pairing code is needed only
  // when the WhatsApp account is not registered on this device.
  const phone = state.creds.registered ? null : await getPairingPhone();
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({
    auth: state,
    version,
    logger,
    browser: ['Ubuntu', 'Chrome', '120.0.0'],
    printQRInTerminal: false
  });
  currentSocket = sock;
  sock.ev.on('creds.update', saveCreds);

  let pairingRequested = false;
  let closed = false;

  async function requestPhonePairingCode() {
    if (closed || currentSocket !== sock || state.creds.registered || !phone || pairingRequested) return;
    pairingRequested = true;
    try {
      const code = await sock.requestPairingCode(phone);
      if (!closed && currentSocket === sock) {
        console.log('WhatsApp phone-number pairing code: ' + code);
        console.log('On your phone: WhatsApp > Linked devices > Link a device > Link with phone number instead.');
      }
    } catch (error) {
      pairingRequested = false;
      console.error('Phone-number pairing request failed:', error?.message || error);
    }
  }

  // Request a phone-number pairing code shortly after socket creation.
  // This does not wait for or depend on a QR event.
  if (phone && !state.creds.registered) {
    setTimeout(() => {
      void requestPhonePairingCode();
    }, 1500);
  }

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (closed || currentSocket !== sock) return;

    if (connection === 'open') {
      console.log('🤖 COCO connected using saved WhatsApp linked-device credentials.');
      console.log('Command prefix:', JSON.stringify(config.prefix));
      startWorldMaintenance(sock);
    }

    if (connection === 'close') {
      closed = true;
      if (worldMaintenanceTimer) {
        clearInterval(worldMaintenanceTimer);
        worldMaintenanceTimer = undefined;
      }
      const code = statusCode(lastDisconnect?.error);
      console.error('WhatsApp connection closed:', code, lastDisconnect?.error?.message || '');
      if (currentSocket === sock) currentSocket = undefined;
      try { sock.ws?.close(); } catch { /* Already closed */ }

      if (code === DisconnectReason.loggedOut || code === DisconnectReason.badSession) {
        if (usingFreshPairingAuth) {
          console.error('Fresh pairing session was rejected too. COCO is stopping to prevent a reconnect loop. Check the number/account, then run npm start to retry.');
          return;
        }

        try {
          await getPairingPhone();
          // Preserve rejected credentials as a timestamped backup, then pair
          // using a clean auth directory so invalid keys aren't reused.
          const backupPath = config.authDirectory + '.rejected-' + Date.now();
          await rename(config.authDirectory, backupPath);
          await mkdir(config.authDirectory, { recursive: true });
          usingFreshPairingAuth = true;
          console.error('Rejected auth was backed up to ' + backupPath + '. Starting one clean phone-number pairing session.');
          scheduleReconnect();
        } catch (error) {
          console.error('Fresh pairing could not be started:', error?.message || error);
          console.error('Check that the auth directory is accessible and set PAIRING_PHONE if needed.');
        }
        return;
      }
      if (code === DisconnectReason.connectionReplaced) {
        console.error('Another WhatsApp connection replaced this session. Not reconnecting to avoid conflicts.');
        return;
      }
      scheduleReconnect();
    }
  });

  const messageQueues = new Map();
  const messageWaiters = [];
  const MAX_CONCURRENT_MESSAGES = 30;
  let activeMessages = 0;

  async function acquireMessageSlot() {
    if (activeMessages >= MAX_CONCURRENT_MESSAGES) {
      await new Promise(resolve => messageWaiters.push(resolve));
    }
    activeMessages++;
  }

  function releaseMessageSlot() {
    activeMessages--;
    const next = messageWaiters.shift();
    if (next) next();
  }

  function enqueueMessage(message) {
    if (!message.message || message.key.fromMe) return;

    // Keep each player's commands in order, while allowing different players
    // to be processed concurrently.
    const senderKey = message.key.participant || message.key.remoteJid || message.key.id;
    const previous = messageQueues.get(senderKey) || Promise.resolve();

    const task = previous.catch(() => {}).then(async () => {
      await acquireMessageSlot();
      try {
        if (closed || currentSocket !== sock) return;
        const content = message.message.ephemeralMessage?.message || message.message;
        const body = content?.conversation || content?.extendedTextMessage?.text || '';
        console.log('[message received]', {
          chatType: message.key.remoteJid?.endsWith('@g.us') ? 'group' : 'direct',
          text: body.slice(0, 80),
          commandPrefixMatch: body.startsWith(config.prefix)
        });
        await handleMessage(sock, message);
        console.log('[message processed]');
      } catch (error) {
        console.error('Message handler failed:', error);
      } finally {
        releaseMessageSlot();
      }
    });

    messageQueues.set(senderKey, task);
    void task.finally(() => {
      if (messageQueues.get(senderKey) === task) messageQueues.delete(senderKey);
    });
  }

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (closed || currentSocket !== sock) return;
    console.log('[messages.upsert]', { type, count: messages?.length ?? 0 });
    for (const message of messages || []) enqueueMessage(message);
  });
}

start().catch(error => console.error('Bot startup failed:', error));
