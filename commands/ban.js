import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,protectedTarget,targetPlayer,parseDuration,durationLabel} from '../lib/admin.js';

function quotedTarget(db,message){
 const jid=message?.message?.extendedTextMessage?.contextInfo?.participant;
 if(!jid)return null;
 const found=Object.entries(db.players||{}).find(([key,p])=>key===jid||phoneDigits(p.phoneNumber)===phoneDigits(jid));
 return found?{jid:found[0],player:found[1]}:null;
}
export default {name:'ban',description:'Issue a timed bot ban',async execute({phone,reply,args,prefix,message}){
 const result=await updateDatabase(db=>{
  staffState(db);
  const actor=roleOf(db,phone);
  if(!['mod','owner','officer','creator'].includes(actor))return {error:'Bot staff permissions required.'};
  let found=null,parts=args.filter(x=>x!=='|');
  const quoted=quotedTarget(db,message);
  if(parts.length&&(/^(?:\+?\d{8,15})$/.test(parts[0])||Object.values(db.players||{}).some(p=>p.playerId?.toLowerCase()===parts[0].toLowerCase()))){
   found=targetPlayer(db,parts.shift());
  }else found=quoted;
  if(!found)return {error:'Usage: '+prefix+'ban 267XXXXXXXX reason 7d, or reply to a player: '+prefix+'ban reason 7d'};
  const durationRaw=parts.pop(),duration=parseDuration(durationRaw);
  if(!duration)return {error:'Add a duration: 30m, 12h, 7d or 30d (maximum 365d).'};
  const reason=parts.join(' ').trim().slice(0,120);
  if(!reason)return {error:'A ban reason is required.'};
  const targetPhone=phoneDigits(found.player.phoneNumber)||phoneDigits(found.jid);
  if(targetPhone.length<8)return {error:'That player has no verified phone number on record.'};
  if(!protectedTarget(db,phone,targetPhone))return {error:'You cannot ban someone with equal or higher staff authority.'};
  if(db.botBans[targetPhone])return {error:'That player is already banned.'};
  const targetRole=roleOf(db,targetPhone),now=Date.now(),expiresAt=new Date(now+duration).toISOString();
  db.botBans[targetPhone]={reason,by:phone,at:new Date(now).toISOString(),expiresAt,duration:durationLabel(duration),jid:found.jid};
  let consequence='';
  if(['mod','owner'].includes(targetRole)){
   const record=db.staffDiscipline[targetPhone]||{banCount:0};
   record.banCount=(record.banCount||0)+1;
   record.lastStaffBanAt=new Date(now).toISOString();
   if(record.banCount>=3){
    db.botMods=db.botMods.filter(x=>x!==targetPhone);
    db.botOwners=db.botOwners.filter(x=>x!==targetPhone);
    record.promotionLockedUntil=new Date(now+30*86400000).toISOString();
    consequence=' Their staff role has been revoked and promotion is locked for 30 days.';
   }
   db.staffDiscipline[targetPhone]=record;
  }
  logStaff(db,phone,'ban',targetPhone+' | '+reason+' | '+durationLabel(duration)+(consequence?' | third staff ban':''));
  return {text:'⛔ Timed bot ban issued. Reason: '+reason+' | Duration: '+durationLabel(duration)+'.'+consequence};
 });
 return reply(result.error||result.text);
}};