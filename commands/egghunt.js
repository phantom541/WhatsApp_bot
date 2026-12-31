import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {giveItem,ITEMS} from '../lib/items.js';
import {awardXp} from '../lib/progression.js';
import {activeDragon} from '../lib/collection.js';
import {EGG_HUNT_COOLDOWN,EGG_SPOTS,eggHuntDud,openEgg,recordArcadeWin} from '../lib/minigames.js';

export default {
 name:'egghunt',
 aliases:['egg','dig'],
 description:'Hunt for dragon eggs and dig one spot for Berries, dragon XP or an item',
 async execute({sender,reply,prefix,args}){
  const choice=args.length?Number(args[0]):null;
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   p.minigames||={};
   const now=Date.now();
   const hunt=p.minigames.eggHunt;
   if(choice===null){
    const remaining=(Number(hunt?.nextAt)||0)-now;
    if(remaining>0)return {error:'⏳ Egg hunt is on cooldown. Try again in '+Math.ceil(remaining/60000)+' minute(s).'};
    p.minigames.eggHunt={startedAt:now,nextAt:now+EGG_HUNT_COOLDOWN,dud:eggHuntDud(),dug:false};
    return {started:true};
   }
   if(!hunt||!Number.isInteger(choice)||choice<1||choice>EGG_SPOTS){
    return {error:'Usage: '+prefix+'egghunt to hide the eggs, then '+prefix+'egghunt <1-'+EGG_SPOTS+'> to dig.'};
   }
   if(hunt.dug)return {error:'You already dug this hunt. Start a new one with '+prefix+'egghunt after the cooldown.'};
   const open=openEgg(choice,hunt.dud);
   if(open.error)return open;
   hunt.dug=true;
   if(open.kind==='berries'){
    const credited=creditCurrency(p,open.amount);
    if(credited.error)return credited;
    recordArcadeWin(p,'eggHunt',open.amount);
    return {...open,balance:credited.balance};
   }
   if(open.kind==='xp'){
    const dragon=activeDragon(p);
    if(dragon){const levels=awardXp(dragon,open.amount);recordArcadeWin(p,'eggHunt');return {...open,dragon:dragon.species,levels};}
    const credited=creditCurrency(p,10);
    if(credited.error)return credited;
    recordArcadeWin(p,'eggHunt',10);
    return {kind:'berries',amount:10,balance:credited.balance};
   }
   if(open.kind==='item'){
    if(!giveItem(p,open.item,1))return {error:'Could not add the item to your bag.'};
    recordArcadeWin(p,'eggHunt');
    return {...open,name:ITEMS[open.item]?.name||open.item};
   }
   return open;
  });
  if(result.error)return reply('🥚 '+result.error);
  if(result.started){
   return reply('🥚 *DRAGON EGG HUNT*\nThree eggs lie in a nest: 1, 2 and 3.\nOne egg is a dud.\nDig with '+prefix+'egghunt <1-3>.\nRewards: Berries, dragon XP for your active dragon, or an item.\nCooldown: 30 minutes.');
  }
  if(result.kind==='dud')return reply('🥚 You dig up spot '+choice+'. The shell is empty. This egg is a dud.');
  if(result.kind==='berries')return reply('🥚 You dig up spot '+choice+'. You find '+result.amount+' Berries!\n👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries.');
  if(result.kind==='xp')return reply('🥚 You dig up spot '+choice+'. You find a dragon egg with a warm glow!\n🐉 '+result.dragon+' gains +'+result.amount+' XP.'+(result.levels?.length?'\n⬆️ Level up! Now Level '+result.levels.at(-1)+'.':''));
  return reply('🥚 You dig up spot '+choice+'. You find an item: '+result.name+'!');
 }
};
