// Shared helpers for WhatsApp group information, settings and moderation.
import {phoneDigits} from './identity.js';

export const isGroupJid = jid => typeof jid === 'string' && jid.endsWith('@g.us');
export const isGroupAdmin = p => p?.admin === 'admin' || p?.admin === 'superadmin';
export const isGroupOwner = p => p?.admin === 'superadmin';
export const jidDigits = jid => phoneDigits(String(jid || '').split('@')[0]);

export const DEFAULT_WELCOME = '👋 Welcome {user} to *{group}*!';
export const DEFAULT_GOODBYE = '👋 {user} left *{group}*.';
export const LINK_PATTERN = /(https?:\/\/|www\.|chat\.whatsapp\.com|wa\.me\/|t\.me\/)/i;

export function fillTemplate(template, {user, group}) {
 return String(template || '').replace(/\{user\}/g, user || '').replace(/\{group\}/g, group || '');
}

export async function getGroupAuth(sock, message) {
 const jid = message?.key?.remoteJid;
 if (!isGroupJid(jid)) return {error: 'This command only works inside a WhatsApp group.'};
 const metadata = await sock.groupMetadata(jid);
 const participants = metadata.participants || [];
 const actorIds = [message.key.participant, message.key.participantPn, message.key.remoteJid].filter(Boolean);
 const actor = participants.find(p => actorIds.some(a => p.id === a || jidDigits(p.id) === jidDigits(a))) || null;
 const botId = sock.user?.id;
 const bot = participants.find(p => jidDigits(p.id) === jidDigits(botId)) || null;
 return {jid, metadata, participants, actor, bot};
}

export function requireActorAdmin(auth, reply) {
 if (auth.error) { reply(auth.error); return null; }
 if (!isGroupAdmin(auth.actor)) { reply('Only WhatsApp group admins can use this command.'); return null; }
 return auth;
}

export function requireBotAdmin(auth, reply) {
 if (!requireActorAdmin(auth, reply)) return null;
 if (!isGroupAdmin(auth.bot)) { reply('Make the bot a WhatsApp group admin first.'); return null; }
 return auth;
}

export function quotedContext(message) {
 const content = message?.message || {};
 return content.extendedTextMessage?.contextInfo || content.imageMessage?.contextInfo || content.videoMessage?.contextInfo || content.documentMessage?.contextInfo || {};
}

export function targetMember(message, args, participants) {
 const ctx = quotedContext(message);
 const mentions = ctx.mentionedJid || [];
 const quoted = ctx.participant;
 const raw = String(args?.[0] || '').trim();
 const number = /^\+?\d{8,15}$/.test(raw) ? raw.replace(/\D/g, '') + '@s.whatsapp.net' : null;
 for (const candidate of [mentions[0], quoted, number].filter(Boolean)) {
  const found = participants.find(p => p.id === candidate || jidDigits(p.id) === jidDigits(candidate));
  if (found) return found;
 }
 return null;
}

export function memberName(p) {
 return p?.notify || p?.name || (p?.id ? '+' + jidDigits(p.id) : 'Unknown');
}

export function groupConfig(db, jid) {
 db.groupTools ||= {};
 db.groupTools[jid] ||= {};
 const config = db.groupTools[jid];
 config.warns ||= {};
 return config;
}

export function setGroupFlag(db, jid, key, value) {
 const config = groupConfig(db, jid);
 config[key] = value;
 return config;
}
