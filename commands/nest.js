import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {giveItem,ITEMS} from '../lib/items.js';
import {awardXp} from '../lib/progression.js';
import {activeDragon} from '../lib/collection.js';
import {NEST_CHOICES,NEST_STREAK_BONUS,nestStreak,openNest,recordArcadeWin,todayKey} from '../lib/minigames.js';

export default {
 name:'nest',
 aliases:['luckynest','lucky'],
 description:'Open one of three lucky nests each day for Berries, dragon XP or an item',
 async execute({sender,reply,prefix,args}){
  const choice=args.length?Number(args[0]):null;
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   p.minigames||={};
   const now=new Date(),today=todayKey(),yesterday=new Date(now.getTime()-86400000).toISOString().slice(0,10);
   const state=p.minigames.nest||{};
   if(choice===null)return {prompt:true,claimed:state.lastDate===today,streak:Number(state.streak)||0};
   if(state.lastDate===today)return {error:'You already opened a nest today. Come back tomorrow.'};
   const streak=nestStreak(state.lastDate,state.streak,today,yesterday);
   const open=openNest(choice,streak);
   if(open.error)return open;
   p.minigames.nest={lastDate:today,streak};
   if(open.kind==='berries'){
    const credited=creditCurrency(p,open.amount);
    if(credited.error)return credited;
    recordArcadeWin(p,'nest',open.amount);
    return {...open,streak,balance:credited.balance};
   }
   if(open.kind==='xp'){
    const dragon=activeDragon(p);
    if(dragon){const levels=awardXp(dragon,open.amount);recordArcadeWin(p,'nest');return {...open,streak,dragon:dragon.species,levels};}
    const credited=creditCurrency(p,10);
    if(credited.error)return credited;
    recordArcadeWin(p,'nest',10);
    return {kind:'berries',amount:10,streak,balance:credited.balance};
   }
   if(!giveItem(p,open.item,1))return {error:'Could not add the item to your bag.'};
   recordArcadeWin(p,'nest');
   return {...open,streak,name:ITEMS[open.item]?.name||open.item};
  });
  if(result.error)return reply('🪺 '+result.error);
  if(result.prompt){
   return reply('🪺 *LUCKY NEST*\nThree nests wait for you: 1, 2 and 3.\nOpen one with '+prefix+'nest <1-'+NEST_CHOICES+'>.\nRewards: Berries, dragon XP for your active dragon, or an item.\nStreak: open '+NEST_STREAK_BONUS+' days in a row to double the reward.'+(result.claimed?'\n✅ You already opened a nest today.':'')+(result.streak?'\n🔥 Current streak: '+result.streak+' day(s).':''));
  }
  const streakLine='🔥 Streak: '+result.streak+' day(s).'+(result.doubled?' Streak bonus: reward doubled!':'');
  if(result.kind==='berries')return reply('🪺 You open nest '+choice+' and find '+result.amount+' Berries!\n👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries.\n'+streakLine);
  if(result.kind==='xp')return reply('🪺 You open nest '+choice+' and find a glowing dragon egg!\n🐉 '+result.dragon+' gains +'+result.amount+' XP.'+(result.levels?.length?'\n⬆️ Level up! Now Level '+result.levels.at(-1)+'.':'')+'\n'+streakLine);
  return reply('🪺 You open nest '+choice+' and find an item: '+result.name+'!\n'+streakLine);
 }
};
