import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetPlayer,targetFromMessage} from '../lib/admin.js';

export default {
 name:'cmdban',
 aliases:['commandban','permban'],
 description:'Permanently block a player from using all COCO commands until the creator lifts the ban',
 async execute({phone,reply,args,prefix,message}){
  const result=await updateDatabase(db=>{
   staffState(db);
   if(!['owner','creator'].includes(roleOf(db,phone)))return {error:'Only an Owner or the Creator can issue an unrestricted command ban.'};
   const resolved=targetFromMessage(message,args);
   const parts=(resolved.fromContext?resolved.args:resolved.args.slice(1)).filter(x=>x!=='|');
   const found=targetPlayer(db,resolved.target);
   if(!found)return {error:'Usage: '+prefix+'cmdban @player reason, or reply to a player: '+prefix+'cmdban reason'};
   const targetPhone=phoneDigits(found.player.phoneNumber)||phoneDigits(found.jid);
   if(targetPhone.length<8)return {error:'That player has no verified phone number on record.'};
   if(roleOf(db,targetPhone)==='creator')return {error:'The creator account is protected.'};
   if(db.botBans[targetPhone])return {error:'That player already has an active bot ban. Use '+prefix+'unban first if you want to replace it.'};
   const reason=parts.join(' ').trim().slice(0,120)||'No reason provided';
   const now=new Date().toISOString();
   db.botBans[targetPhone]={reason,by:phone,at:now,expiresAt:null,duration:'PERMANENT',jid:found.jid,scope:'all-commands'};
   logStaff(db,phone,'permanent command ban',targetPhone+' | '+reason);
   return {text:'⛔ *PERMANENT COMMAND BAN ISSUED*\n\n👤 Player: '+(found.player.playerId||targetPhone)+'\n📌 Scope: All COCO commands\n📝 Reason: '+reason+'\n🔒 Duration: Until creator lifts the ban\n\nLift by tagging or replying to the player: '+prefix+'unban @player.'};
  });
  return reply(result.error||result.text);
 }
};
