import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {creditCurrency} from '../lib/economy.js';
export default {name:'daily',requiresStarter:true,description:'Claim daily Berries',async execute({sender,phone,reply}){
 const r=await updateDatabase(db=>{
  const p=db.players[sender],today=new Date().toISOString().slice(0,10),yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
  if(p.lastDaily===today)return {error:'Already claimed today.'};
  const base={player:1,officer:1,mod:1,owner:1,creator:1}[roleOf(db,phone)];
  if(!base)return {error:'Your role could not be validated. Please contact staff.'};
  const streak=p.lastDaily===yesterday?Math.max(1,Number(p.dailyStreak)||1)+1:1;
  // Day 1-3 give the base reward. From day 4, add +1 Berry per day, up to +5.
  const bonus=streak>=4?Math.min(streak-3,5):0;
  const coins=base+bonus;
  const credited=creditCurrency(p,coins);
  if(credited.error)return credited;
  p.lastDaily=today;p.dailyStreak=streak;
  return {coins,base,bonus,streak};
 });
 if(r.error)return reply(r.error);
 return reply('🎁 Daily Berries: +'+r.coins+' (Day '+r.streak+' streak'+(r.bonus?', +'+r.bonus+' streak bonus':'')+')\n🔥 Streak reward: +1 extra Berry after day 3, up to +5.');
}};
