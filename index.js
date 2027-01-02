import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout, loadEnvFile } from 'node:process';
import { mkdir, rename } from 'node:fs/promises';
import { config } from './config.js';
import { extractMessageText, handleMessage } from './handlers/commands.js';
import { updateDatabase } from './lib/database.js';
import { handleGroupParticipants } from './lib/group-moderation.js';
import { expireWorld } from './lib/world-events.js';
import { reportError, isRecoverableSocketError } from './lib/error-handler.js';

// Load local API credentials before the bot handles commands. .env is gitignored.\ntry { loadEnvFile('.env'); } catch (error) { if (error?.code !== 'ENOENT') throw error; }\n\nconst logger = pino({ level: 'silent' });
let currentSocket;
let reconnectTimer;
let worldMaintenanceTimer;
let pairingPhone = String(process.env.PAIRING_PHONE || '').replace(/\D/g, '');
let usingFreshPairingAuth = false;

process.on('uncaughtException', error => {
  // Baileys can throw a bad-request while handling an incoming message retry
  // (for example, during assertSessions). Recover only this known socket error.
  if (isRecoverableSocketError(error)) {
    // A Baileys internal message retry can reject with "bad-request" while
    // Signal decryption is recovering. Restarting the socket here causes a
    // reconnect loop and does not repair the sender's session keys.
    console.error('Baileys message-session retry failed (bad-request). Keeping the current socket alive; the affected message may not be readable.');
    return;
  }

  reportError(error, { scope: 'process', operation: 'uncaughtException' });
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
      reportError(error, { scope: 'connection', operation: 'reconnect' });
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
          for (const group of groups) events.push({ group, text: '🏁 Tournament registration for *' + tournament.name + '* is now closed. Participants: ' + tournament.participants.length + '/' + tournament.maxParticipants + '. Use '+config.prefix+'tournament status for details.' });
        }
        return events;
      });
      for (const event of events) {
        if (event.group?.endsWith('@g.us')) {
          await sock.sendMessage(event.group, { text: event.text });
        }
      }
    } catch (error) {
      reportError(error, { scope: 'maintenance', operation: 'world-events' });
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

  // Track IDs of replies sent by COCO so its own messages never trigger commands.
  const sentMessageIds = new Set();
  const sendMessage = sock.sendMessage?.bind(sock);
  if (sendMessage) {
    sock.sendMessage = async (...args) => {
      const sent = await sendMessage(...args);
      const id = sent?.key?.id;
      if (id) {
        sentMessageIds.add(id);
        if (sentMessageIds.size > 2000) sentMessageIds.delete(sentMessageIds.values().next().value);
      }
      return sent;
    };
  }
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('group-participants.update', event => {
    if (closed || currentSocket !== sock) return;
    handleGroupParticipants(sock, event).catch(error => reportError(error, { scope: 'group', operation: 'participants' }));
  });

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
      reportError(error, { scope: 'connection', operation: 'phone-pairing' });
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
          reportError(error, { scope: 'connection', operation: 'fresh-pairing' });
          console.error('Check that the auth directory is accessible and set PAIRING_PHONE if needed.');
        }
        return;
      }
      if (code === DisconnectReason.connectionReplaced || code === 401) {
        console.error('WhatsApp reported a session conflict (connection replaced / 401). COCO will not auto-reconnect and compete with another linked-device session. Stop all COCO hosts, then resolve linked devices in WhatsApp and restart once.');
        return;
      }
      if (code === 515) {
        console.error('WhatsApp requested a socket restart (515). Reconnecting once through the normal reconnect timer; if it repeats, stop COCO and relink after checking for competing hosts.');
      }
      scheduleReconnect();
    }
  });

  async function processMessage(message) {
    if (!message?.message || !message.key) return;
    if (closed || currentSocket !== sock) return;

    try {
      if (message.key.fromMe) {
        // Allow commands typed on COCO's own number (self-chat or from its linked
        // phone), but ignore COCO's own replies and ordinary outgoing chat.
        if (sentMessageIds.has(message.key.id)) return;
        const body = extractMessageText(message);
        if (!body.startsWith(config.prefix)) return;
      }
      const body = extractMessageText(message);
      // Avoid synchronous console spam for every group chat message; log only commands.
      if (body.startsWith(config.prefix)) {
        console.log('[command received]', { chatType: message.key.remoteJid?.endsWith('@g.us') ? 'group' : 'direct', command: body.slice(0, 50) });
      }
      await handleMessage(sock, message);
    } catch (error) {
      reportError(error, { scope: 'message', operation: 'handleMessage' });
    }
  }

  // Keep each chat's messages in arrival order. Every message is processed;
  // different chats still run in parallel so busy groups do not block others.
  const chatQueues = new Map();
  function enqueueMessage(message) {
    const key = message.key.remoteJid || 'unknown';
    const previous = chatQueues.get(key) || Promise.resolve();
    const task = previous.catch(() => {}).then(() => processMessage(message));
    chatQueues.set(key, task);
    void task.finally(() => {
      if (chatQueues.get(key) === task) chatQueues.delete(key);
    });
  }

  const seenMessageIds = new Set();
  function rememberMessageId(id) {
    seenMessageIds.add(id);
    if (seenMessageIds.size > 3000) seenMessageIds.delete(seenMessageIds.values().next().value);
  }

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (closed || currentSocket !== sock) return;
    // Baileys can emit large batches of ordinary chat messages; keep logs quiet for speed.
    for (const message of messages || []) {
      if (!message?.message || !message.key) continue;
      // Skip old history-sync messages, which are not new commands.
      if (type !== 'notify') {
        const rawStamp = Number(message.messageTimestamp);
        const stampMs = Number.isFinite(rawStamp) && rawStamp > 0 ? (rawStamp > 1e12 ? rawStamp : rawStamp * 1000) : 0;
        if (stampMs && Date.now() - stampMs > 120000) continue;
      }
      const id = message.key.id;
      if (id) {
        if (seenMessageIds.has(id)) continue;
        rememberMessageId(id);
      }
      enqueueMessage(message);
    }
  });
}

start().catch(error => reportError(error, { scope: 'startup', operation: 'start' }));

process.on('unhandledRejection', reason => {
  // Baileys may reject an internal message-session retry with this known
  // socket error. Treat it like the equivalent uncaught socket exception:
  // close the stale connection and reconnect instead of killing COCO.
  if (isRecoverableSocketError(reason)) {
    // Do not tear down a healthy connection for a rejected internal retry.
    // Reconnects reuse the same Signal session state and can amplify the loop.
    console.error('Baileys message-session retry failed (bad-request). Staying connected; the affected message may not be readable.');
    return;
  }

  reportError(reason, { scope: 'process', operation: 'unhandledRejection' });
  process.exit(1);
});
