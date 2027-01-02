// Shared helpers for WhatsApp group information, settings and moderation.
import {phoneDigits} from './identity.js';
import {roleOf} from './roles.js';
import {readDatabase} from './database.js';

export const isGroupJid=jid=>typeof jid==='string'&&jid.endsWith('@g.us');
export const isGroupAdmin=p=>p?.admin==='admin'||p?.admin==='superadmin';
export const isGroupOwner=p=>p?.admin==='superadmin';
export const jidDigits=jid=>phoneDigits(String(jid||'').split('@')[0]);
export const DEFAULT_WELCOME='👋 Welcome {user} to *{group}*!';
export const DEFAULT_GOODBYE='👋 {user} left *{group}*.';
export const LINK_PATTERN=/(https?:\/\/|www\.|chat\.whatsapp\.com|wa\.me\/|t\.me\/)/i;
export function fillTemplate(template,{user,group}){return String(template||'').replace(/\{user\}/g,user||'').replace(/\{group\}/g,group||'');}

export async function getGroupAuth(sock,message){
 const jid=message?.key?.remoteJid;
 if(!isGroupJid(jid))return {error:'This command only works inside a WhatsApp group.'};
 const metadata=await sock.groupMetadata(jid),participants=metadata.participants||[];
 const actorIds=[message.key.participant,message.key.participantPn,message.key.remoteJid].filter(Boolean);
 const actor=participants.find(p=>actorIds.some(a=>p.id===a||jidDigits(p.id)===jidDigits(a)))||null;
 const botId=sock.user?.id,bot=participants.find(p=>jidDigits(p.id)===jidDigits(botId))||null;
 const actorPhone=jidDigits(message.key.participantPn||message.key.participant||'');
 const db=await readDatabase();
 return {jid,metadata,participants,actor,bot,actorPhone,actorRole:roleOf(db,actorPhone)};
}
function isBotStaff(auth){
 return ['creator','owner','officer','mod'].includes(auth?.actorRole);
}
export function requireActorAdmin(auth,reply){
 if(auth.error){reply(auth.error);return null;}
 if(!isGroupAdmin(auth.actor)&&!isBotStaff(auth)){reply('Only WhatsApp group admins or authorised COCO staff can use this command.');return null;}
 return auth;
}
export function requireBotAdmin(auth,reply){
 if(!requireActorAdmin(auth,reply))return null;
 if(!isGroupAdmin(auth.bot)){reply('Make the bot a WhatsApp group admin first.');return null;}
 return auth;
}
export function quotedContext(message){
 let content=message?.message||{};
 for(let i=0;i<6;i++){
  const next=content.ephemeralMessage?.message||content.viewOnceMessage?.message||content.viewOnceMessageV2?.message||content.viewOnceMessageV2Extension?.message||content.documentWithCaptionMessage?.message;
  if(!next)break;content=next;
 }
 return content.extendedTextMessage?.contextInfo||content.imageMessage?.contextInfo||content.videoMessage?.contextInfo||content.documentMessage?.contextInfo||content.buttonsResponseMessage?.contextInfo||content.listResponseMessage?.contextInfo||{};
}
export function targetMember(message,args,participants){
 const ctx=quotedContext(message),mentions=ctx.mentionedJid||[];
 const quoted=ctx.participantPn||ctx.participant;
 const raw=String(args?.[0]||'').trim();
 const number=/^\+?\d{8,15}$/.test(raw)?raw.replace(/\D/g,'')+'@s.whatsapp.net':null;
 for(const candidate of [...mentions,quoted,number].filter(Boolean)){
  const found=participants.find(p=>p.id===candidate||jidDigits(p.id)===jidDigits(candidate));
  if(found)return found;
 }
 return null;
}
export function memberName(p){return p?.notify||p?.name||(p?.id?'+'+jidDigits(p.id):'Unknown');}
export function groupConfig(db,jid){db.groupTools||={};db.groupTools[jid]||={};const config=db.groupTools[jid];config.warns||={};return config;}
export function setGroupFlag(db,jid,key,value){const config=groupConfig(db,jid);config[key]=value;return config;}
