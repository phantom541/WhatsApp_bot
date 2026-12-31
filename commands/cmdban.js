import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetPlayer} from '../lib/admin.js';

function quotedTarget(db,message){
 const jid=message?.message?.extendedTextMessage?.contextInfo?.participant;
 if(!jid)return null;
 const found=Object.entries(db.players||{}).find(([key,p])=>key===jid||phoneDigits(p.phoneNumber)===phoneDigits(jid));
 return found?{jid:found[0],player:found[1]}:null;
}

export default {
 name:'cmdban',
 aliases:['commandban','permban'],
 description:'Permanently block a player from using all COCO commands until the creator lifts the ban',
 async execute({phone,reply,args,prefix,message}){
  const result=await updateDatabase(db=>{
   staffState(db);
   if(!['owner','creator'].includes(roleOf(db,phone)))return {error:'Only an Owner or the Creator can issue an unrestricted command ban.'};
   const parts=args.filter(x=>x!=='|');
   let found=null;
   if(parts.length&&(/^(?:\+?\d{8,15})$/.test(parts[0])||Object.values(db.players||{}).some(p=>p.playerId?.toLowerCase()===parts[0].toLowerCase()))){
    found=targetPlayer(db,parts.shift());
   }else found=quotedTarget(db,message);
   if(!found)return {error:'Usage: '+prefix+'cmdban 267XXXXXXXX reason, or reply to a player: '+prefix+'cmdban reason'};
   const targetPhone=phoneDigits(found.player.phoneNumber)||phoneDigits(found.jid);
   if(targetPhone.length<8)return {error:'That player has no verified phone number on record.'};
   if(roleOf(db,targetPhone)==='creator')return {error:'The creator account is protected.'};
   if(db.botBans[targetPhone])return {error:'That player already has an active bot ban. Use '+prefix+'unban first if you want to replace it.'};
   const reason=parts.join(' ').trim().slice(0,120)||'No reason provided';
   const now=new Date().toISOString();
   db.botBans[targetPhone]={reason,by:phone,at:now,expiresAt:null,duration:'PERMANENT',jid:found.jid,scope:'all-commands'};
   logStaff(db,phone,'permanent command ban',targetPhone+' | '+reason);
   return {text:'⛔ *PERMANENT COMMAND BAN ISSUED*\n\n👤 Player: '+(found.player.playerId||targetPhone)+'\n📌 Scope: All COCO commands\n📝 Reason: '+reason+'\n🔒 Duration: Until creator lifts the ban\n\nLift with '+prefix+'unban '+targetPhone+'.'};
  });
  return reply(result.error||result.text);
 }
};
