import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetPlayer,safeAmount} from '../lib/admin.js';
const SELF_GRANT_WEEKLY_COUNT=7;
export default {name:'grant',description:'Bot staff grant Berries to a registered rider',async execute({phone,reply,args,prefix}){
 const target=args[0]==='me'?phone:phoneDigits(args[0]),amount=safeAmount(args[1],1000000),self=args[0]==='me'||(phoneDigits(phone)===target);
 if(target.length<8||!amount)return reply('Usage: '+prefix+'grant 267XXXXXXXX 500 (or '+prefix+'grant me 500)');
 const result=await updateDatabase(db=>{
 staffState(db);if(roleRank(roleOf(db,phone))<1)return 'Bot moderator role required.';
 const found=targetPlayer(db,target);if(!found)return 'Target must be registered with a phone number.';
 if(self){
  if(amount>SELF_GRANT_PER_USE)return '🛑 Self-grant limit: max '+SELF_GRANT_PER_USE+' Berries per grant. Use '+prefix+'setcoins only if you have creator access.';
  const day=new Date().toISOString().slice(0,10),key=phoneDigits(phone);db.staffSelfGrants||={};const record=db.staffSelfGrants[key]||{day,count:0,total:0};
  if(record.day!==day){record.day=day;record.count=0;record.total=0;}
  if(record.count>=SELF_GRANT_COUNT||record.total+amount>SELF_GRANT_DAILY)return '⏳ Self-grant daily cap reached ('+SELF_GRANT_DAILY+' Berries / '+SELF_GRANT_COUNT+' grants). Try again tomorrow.';
  record.count++;record.total+=amount;db.staffSelfGrants[key]=record;
 }
 found.player.coins=(found.player.coins||0)+amount;
 logStaff(db,phone,'grant',target+' +'+amount+(self?' [SELF-GRANT WEEKLY USE '+db.staffSelfGrants[phoneDigits(phone)].count+'/'+SELF_GRANT_WEEKLY_COUNT+']':''));
 return '🪙 Granted '+amount+' Berries. New balance: '+found.player.coins+(self?'\nWeekly self-grant uses: '+db.staffSelfGrants[phoneDigits(phone)].count+'/'+SELF_GRANT_WEEKLY_COUNT:'');
 });return reply(result);
}};
