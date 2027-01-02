import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetPlayer,safeAmount,targetFromMessage} from '../lib/admin.js';
const SELF_GRANT_WEEKLY_COUNT=7;
export default {name:'grant',description:'Bot staff grant Berries to a registered rider',async execute({phone,reply,args,prefix,message,sock}){
 const resolved=targetFromMessage(message,args),self=args[0]==='me',target=self?phone:resolved.target,rest=self?args.slice(1):(resolved.fromContext?resolved.args:resolved.args.slice(1)),amount=safeAmount(rest[0],1000000);
 if(!target||!amount)return reply('Usage: '+prefix+'grant @player 500, or reply to a player with '+prefix+'grant 500. Use '+prefix+'grant me 500 for your own weekly self-grant.');
 const result=await updateDatabase(db=>{
 staffState(db);if(roleRank(roleOf(db,phone))<1)return 'Bot moderator role required.';
 const found=targetPlayer(db,target);if(!found)return 'Tag a registered player or reply to their message.';
 if(self){
  const now=new Date(),weekStart=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
  weekStart.setUTCDate(weekStart.getUTCDate()-((weekStart.getUTCDay()+6)%7));
  const week=weekStart.toISOString().slice(0,10),key=phoneDigits(phone);
  db.staffSelfGrants||={};const record=db.staffSelfGrants[key]||{week,count:0};
  if(record.week!==week){record.week=week;record.count=0;}
  if(record.count>=SELF_GRANT_WEEKLY_COUNT)return '⏳ Weekly self-grant command limit reached (7 uses per week). Try again next week.';
  record.count++;db.staffSelfGrants[key]=record;
 }
 found.player.coins=(found.player.coins||0)+amount;
 logStaff(db,phone,'grant',target+' +'+amount+(self?' [SELF-GRANT WEEKLY USE '+db.staffSelfGrants[phoneDigits(phone)].count+'/'+SELF_GRANT_WEEKLY_COUNT+']':''));
 return {text:'🍓 Granted '+amount+' Berries to '+(found.player.whatsappName||found.player.username||'the rider')+'. New balance: '+found.player.coins+(self?'\nWeekly self-grant uses: '+db.staffSelfGrants[phoneDigits(phone)].count+'/'+SELF_GRANT_WEEKLY_COUNT:''),jid:found.jid};
 });if(typeof result==='string')return reply(result);if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text:result.text,mentions:[result.jid]},{quoted:message});return reply(result.text);
}};
