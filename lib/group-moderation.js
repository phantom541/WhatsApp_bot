// Live group moderation and welcome/goodbye messages.
import {readDatabase} from './database.js';
import {config} from '../config.js';
import {isGroupJid, isGroupAdmin, jidDigits, LINK_PATTERN, fillTemplate, DEFAULT_WELCOME, DEFAULT_GOODBYE} from './group-tools.js';

const spamTracker = new Map();
const SPAM_WINDOW = 10_000;
const SPAM_LIMIT = 6;

export function extractGroupText(message) {
 let content = message?.message;
 for (let depth = 0; depth < 6 && content; depth++) {
  const next = content.ephemeralMessage?.message || content.viewOnceMessage?.message || content.viewOnceMessageV2?.message || content.viewOnceMessageV2Extension?.message;
  if (!next) break;
  content = next;
 }
 return content?.conversation || content?.extendedTextMessage?.text || content?.imageMessage?.caption || content?.videoMessage?.caption || '';
}

export async function deleteGroupMessage(sock, jid, key) {
 try { await sock.sendMessage(jid, {delete: key}); return true; }
 catch (error) { console.error('Group message delete failed:', error?.message || error); return false; }
}

// Returns true when the message was removed by moderation.
export async function moderateGroupMessage(sock, message) {
 const jid = message?.key?.remoteJid;
 if (!isGroupJid(jid) || message.key.fromMe) return false;
 const text = extractGroupText(message);
 if (text.startsWith(config.prefix)) return false;
 const db = await readDatabase();
 const group = db.groupTools?.[jid];
 if (!group || (!group.antilink && !group.antispam)) return false;
 const sender = message.key.participant || message.key.remoteJid;
 if (!sender) return false;
 const linkHit = group.antilink && LINK_PATTERN.test(text);
 const spamKey = jid + ':' + sender;
 const now = Date.now();
 let spamHit = false;
 if (group.antispam) {
  const record = spamTracker.get(spamKey);
  if (!record || now - record.firstAt > SPAM_WINDOW) spamTracker.set(spamKey, {firstAt: now, count: 1});
  else {
   record.count += 1;
   if (record.count > SPAM_LIMIT) {
    spamHit = true;
    spamTracker.delete(spamKey);
   }
  }
 }
 if (!linkHit && !spamHit) return false;
 let metadata;
 try { metadata = await sock.groupMetadata(jid); } catch { return false; }
 const participants = metadata.participants || [];
 const senderDigits = jidDigits(sender);
 const member = participants.find(p => p.id === sender || jidDigits(p.id) === senderDigits);
 if (isGroupAdmin(member)) return false;
 const bot = participants.find(p => jidDigits(p.id) === jidDigits(sock.user?.id));
 if (!isGroupAdmin(bot)) return false;
 await deleteGroupMessage(sock, jid, message.key);
 if (linkHit) await sock.sendMessage(jid, {text: '🔗 @' + senderDigits + ', links are not allowed here.', mentions: [sender]});
 else await sock.sendMessage(jid, {text: '🚫 @' + senderDigits + ', slow down. Too many messages at once.', mentions: [sender]});
 return true;
}

export async function handleGroupParticipants(sock, event) {
 const jid = event?.id;
 if (!isGroupJid(jid)) return;
 const action = event?.action;
 if (action !== 'add' && action !== 'remove') return;
 const db = await readDatabase();
 const group = db.groupTools?.[jid];
 if (!group) return;
 const isWelcome = action === 'add' && group.welcome;
 const isGoodbye = action === 'remove' && group.goodbye;
 if (!isWelcome && !isGoodbye) return;
 let subject = 'the group';
 try { subject = (await sock.groupMetadata(jid)).subject || subject; } catch { /* keep fallback */ }
 for (const participant of event.participants || []) {
  const memberJid = typeof participant === 'string' ? participant : participant?.id;
  if (!memberJid) continue;
  const user = '@' + jidDigits(memberJid);
  const template = isWelcome ? (group.welcomeText || DEFAULT_WELCOME) : (group.goodbyeText || DEFAULT_GOODBYE);
  const text = fillTemplate(template, {user, group: subject});
  try { await sock.sendMessage(jid, {text, mentions: [memberJid]}); }
  catch (error) { console.error('Group welcome/goodbye failed:', error?.message || error); }
 }
}
