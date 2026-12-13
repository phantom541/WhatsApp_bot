import {phoneDigits} from './identity.js';
import {roleOf,roleRank,ensureRoles} from './roles.js';
export function targetPlayer(db,query){
 const value=String(query||'').trim(),digits=phoneDigits(value);
 const entries=Object.entries(db.players||{});
 const matches=entries.filter(([jid,p])=>p.playerId?.toLowerCase()===value.toLowerCase()||(digits.length>=8&&phoneDigits(p.phoneNumber)===digits)||(digits.length>=8&&jid.startsWith(digits+'@')));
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
 const actorRole=roleOf(db,actor),targetRole=roleOf(db,target);
 if(targetRole==='creator')return false;
 if(actorRole==='creator')return true;
 if(actorRole==='officer')return ['player','mod','owner'].includes(targetRole);
 return roleRank(actorRole)>roleRank(targetRole);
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
