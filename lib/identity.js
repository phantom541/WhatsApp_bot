import {createHash} from 'node:crypto';
export const phoneDigits=value=>String(value||'').split('@')[0].split(':')[0].replace(/\D/g,'');
const bareJid=jid=>typeof jid==='string'&&jid.includes('@')?jid.split(':')[0]:null;
export function ownJidFromSocket(sock){
 const raw=sock?.user?.id||sock?.user?.lid;
 return bareJid(raw);
}
export function messageSenderJid(message,sock){
 const k=message?.key||{};
 const own=ownJidFromSocket(sock);
 if(!k.remoteJid?.endsWith('@g.us'))return bareJid(k.remoteJid)||own;
 return bareJid(k.participant)||own||bareJid(k.remoteJid);
}
export function resolvePlayerKey(players,sender,phone,extraJids=[]){
 const list=players||{};
 const candidates=[sender,...extraJids].map(bareJid).filter(Boolean);
 for(const jid of candidates)if(list[jid])return jid;
 const numbers=new Set();
 const phoneNumber=phoneDigits(phone);
 if(phoneNumber.length>=8)numbers.add(phoneNumber);
 for(const jid of candidates)if(jid.endsWith('@s.whatsapp.net')){const digits=phoneDigits(jid);if(digits.length>=8)numbers.add(digits);}
 for(const [key,player] of Object.entries(list)){
  const stored=phoneDigits(player?.phoneNumber);
  if(numbers.size&&stored.length>=8&&numbers.has(stored))return key;
  const keyDigits=key.endsWith('@s.whatsapp.net')?phoneDigits(key):'';
  if(numbers.size&&keyDigits.length>=8&&numbers.has(keyDigits))return key;
  const known=Array.isArray(player?.knownJids)?player.knownJids:[];
  if(known.some(jid=>candidates.includes(bareJid(jid))))return key;
 }
 return bareJid(sender)||sender;
}
export function rememberPlayerJids(player,...jids){
 if(!player)return;
 const existing=Array.isArray(player.knownJids)?player.knownJids:[];
 const next=[...new Set([...existing,...jids.map(bareJid).filter(jid=>jid&&!jid.endsWith('@g.us'))])].slice(-8);
 if(next.length)player.knownJids=next;
}
export function phoneFromMessage(message){
 const k=message.key||{};
 for(const jid of [k.participantPn,k.senderPn,k.remoteJidPn,k.participant,k.remoteJid]){
  if(typeof jid==='string'&&jid.endsWith('@s.whatsapp.net'))return phoneDigits(jid);
 }
 return null;
}
export function displayName(message){return String(message.pushName||'Dragon Rider').trim().replace(/[\r\n]/g,' ').slice(0,40);}
export function playerTag(name,phone){return String(name||'Dragon Rider').replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'_').slice(0,22)+'#'+createHash('sha256').update(String(phone||'unknown')).digest('hex').slice(0,8).toUpperCase();}
