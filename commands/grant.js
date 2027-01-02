import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetPlayer,safeAmount,targetFromMessage} from '../lib/admin.js';
const SELF_GRANT_WEEKLY_COUNT=7;
export default {name:'grant',description:'Bot staff grant Berries to a registered rider',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=args[0]==='me'?phone:resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),amount=safeAmount(rest[0],1000000),self=args[0]==='me'||phoneDigits(phone)===phoneDigits(target);
 if(!target||!amount)return reply('Usage: '+prefix+'grant NUMBER 500, tag a player, or reply to their message with '+prefix+'grant 500.');
 const result=await updateDatabase(db=>{
 staffState(db);if(roleRank(roleOf(db,phone))<1)return 'Bot moderator role required.';
 const found=targetPlayer(db,target);if(!found)return 'Target must be registered with a phone number.';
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
 return '🍓 Granted '+amount+' Berries. New balance: '+found.player.coins+(self?'\nWeekly self-grant uses: '+db.staffSelfGrants[phoneDigits(phone)].count+'/'+SELF_GRANT_WEEKLY_COUNT:'');
 });return reply(result);
}};
