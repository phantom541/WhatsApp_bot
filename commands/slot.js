import {updateDatabase} from '../lib/database.js';
import {roleRank,roleOf} from '../lib/roles.js';
const SYMBOLS=['🐉','🔥','💎','⚡','🌙','👑'];
const MAX_BET=10000000;
export default {name:'slot',aliases:['bet'],requiresStarter:true,description:'Bet virtual coins in a slot machine',async execute({sender,phone,reply,args,prefix}){
 const bet=Number(args[0]);
 if(!Number.isSafeInteger(bet)||bet<1||bet>MAX_BET)return reply('Usage: '+prefix+'slot <amount> (1 to '+MAX_BET.toLocaleString('en-US')+' coins).');
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const role=roleOf(db,phone),now=Date.now();
  if(roleRank(role)<2){
   const wait=25000-(now-(p.lastSlotAt||0));
   if(wait>0)return {error:'Slot cooldown: wait '+Math.ceil(wait/1000)+' seconds.'};
  }
  if((p.coins||0)<bet)return {error:'Not enough coins. Your balance is '+(p.coins||0)+'.'};
  const reels=Array.from({length:3},()=>SYMBOLS[Math.floor(Math.random()*SYMBOLS.length)]);
  p.coins-=bet;p.lastSlotAt=now;
  const triple=reels.every(x=>x===reels[0]),pair=!triple&&new Set(reels).size===2;
  const winnings=triple?bet*8:pair?bet*2:0;
  p.coins+=winnings;
  return {reels,winnings,balance:p.coins,bet};
 });
 if(result.error)return reply(result.error);
 const win=result.winnings>0?'\n🎉 '+(result.winnings===result.bet*8?'Triple match!':'Pair match!')+' Payout: '+result.winnings.toLocaleString('en-US')+' coins.':'\nNo match. Your bet was lost.';
 return reply('🎰 *COCO SLOT*\n┏━━━━━━━━━━┓\n┃ '+result.reels.join('  ')+' ┃\n┗━━━━━━━━━━┛\nBet: '+result.bet.toLocaleString('en-US')+' coins'+win+'\nBalance: '+result.balance.toLocaleString('en-US'));
}};