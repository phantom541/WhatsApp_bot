import {phoneDigits} from './identity.js';
import {roleOf,canManage,ensureRoles} from './roles.js';
export function targetFromMessage(message,args=[]){
 const content=message?.message?.ephemeralMessage?.message||message?.message||{};
 const context=content?.extendedTextMessage?.contextInfo||content?.imageMessage?.contextInfo||content?.videoMessage?.contextInfo||content?.documentMessage?.contextInfo||{};
 const mentioned=(context.mentionedJid||[]).filter(Boolean);
 const quoted=[context.participantPn,context.participant,message?.key?.participantPn,message?.key?.participant].filter(Boolean);
 const jid=mentioned[0]||quoted[0]||null;
 const raw=String(args[0]||'').trim();
 const isMention=raw.startsWith('@');
 return {target:jid||raw,args:isMention?args.slice(1):args,fromContext:Boolean(jid)};
}
export function targetPlayer(db,query){
 const value=String(query||'').trim(),digits=phoneDigits(value);
 const entries=Object.entries(db.players||{});
 const matches=entries.filter(([jid,p])=>jid===value||p.playerId?.toLowerCase()===value.toLowerCase()||(digits.length>=8&&phoneDigits(p.phoneNumber)===digits)||(digits.length>=8&&jid.startsWith(digits+'@'))||(value.includes('@lid')&&jid===value));
 return matches.length===1?{jid:matches[0][0],player:matches[0][1]}:null;
}
export function staffState(db){
 ensureRoles(db);
 if(!db.botBans)db.botBans={};
 if(!db.botSettings)db.botSettings={enabled:true};
 if(!Array.isArray(db.auditLog))db.auditLog=[];
 if(!db.staffDiscipline||typeof db.staffDiscipline!=='object')db.staffDiscipline={};
}
export function logStaff(db,actor,action,detail){
 staffState(db);
 db.auditLog.push({when:new Date().toISOString(),actor:actor||'unknown',action,detail:String(detail||'').slice(0,160)});
 if(db.auditLog.length>200)db.auditLog.splice(0,db.auditLog.length-200);
}
export function protectedTarget(db,actor,target){
 return canManage(roleOf(db,actor),roleOf(db,target));
}
export function safeAmount(raw,max=1000000){const n=Number(raw);return Number.isSafeInteger(n)&&n>0&&n<=max?n:null;}
export function parseDuration(raw){
 const match=String(raw||'').trim().match(/^(\d+)(m|h|d)$/i);
 if(!match)return null;
 const amount=Number(match[1]),unit=match[2].toLowerCase();
 const ms=amount*({m:60000,h:3600000,d:86400000}[unit]);
 return Number.isSafeInteger(ms)&&ms>=60000&&ms<=365*86400000?ms:null;
}
export function durationLabel(ms){
 if(ms%86400000===0)return (ms/86400000)+'d';
 if(ms%3600000===0)return (ms/3600000)+'h';
 return (ms/60000)+'m';
}
export function expireBans(db,now=Date.now()){
 staffState(db);
 for(const [number,ban] of Object.entries(db.botBans)){
  if(ban.expiresAt&&Date.parse(ban.expiresAt)<=now)delete db.botBans[number];
 }
}
