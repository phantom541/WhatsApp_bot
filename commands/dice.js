import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {canPay,DICE_CUT_RATE,DICE_LOBBY_MS,DICE_MAX_BET,DICE_MIN_BET,dicePot,recordArcadeWin,resolveDiceDuel} from '../lib/minigames.js';

const nameOf=p=>p?.whatsappName||p?.username||'Rider';

export default {
 name:'dice',
 aliases:['roll','diceduel'],
 description:'Dice duel another rider: open a bet, then they accept. Highest roll wins the pot',
 async execute({sender,reply,prefix,args,message}){
  const chat=message?.key?.remoteJid;
  if(!chat)return reply('🎲 Dice duels need a chat.');
  const action=(args[0]||'').toLowerCase();
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   db.minigames||={};
   db.minigames.dice||={};
   const now=Date.now();
   let duel=db.minigames.dice[chat];
   if(duel&&Number(duel.expiresAt)<=now){delete db.minigames.dice[chat];duel=null;}
   if(action==='cancel'){
    if(!duel||duel.challenger!==sender)return {error:'You have no open dice duel to cancel.'};
    delete db.minigames.dice[chat];
    return {cancelled:true};
   }
   if(action==='accept'){
    if(!duel)return {error:'No open dice duel here. Open one with '+prefix+'dice <bet>.'};
    if(duel.challenger===sender)return {error:'You cannot accept your own duel.'};
    const challenger=db.players?.[duel.challenger];
    if(!challenger)return {error:'The challenger is no longer registered.'};
    const bet=duel.bet;
    if(!canPay(p,bet)||!canPay(challenger,bet))return {error:'Both players need at least '+bet.toLocaleString('en-US')+' Berries in the pouch.'};
    p.coins=Number(p.coins)-bet;
    challenger.coins=Number(challenger.coins)-bet;
    const roll=resolveDiceDuel(),pot=dicePot(bet);
    const challengerWon=roll.aTotal>roll.bTotal,winner=challengerWon?challenger:p;
    const credited=creditCurrency(winner,pot.prize);
    if(credited.error)return credited;
    recordArcadeWin(winner,'dice',pot.prize);
    delete db.minigames.dice[chat];
    return {done:true,...roll,...pot,winner:challengerWon?'challenger':'opponent',winnerName:nameOf(winner),challengerName:nameOf(challenger),opponentName:nameOf(p),bet,challengerPouch:challenger.coins,opponentPouch:p.coins};
   }
   if(duel&&duel.challenger!==sender){
    return {error:'Another duel is already open here. Accept it with '+prefix+'dice accept or wait for it to expire.'};
   }
   const bet=Number(args[0]);
   if(!Number.isSafeInteger(bet)||bet<DICE_MIN_BET||bet>DICE_MAX_BET){
    return {error:'Usage: '+prefix+'dice <bet> ('+DICE_MIN_BET.toLocaleString('en-US')+'-'+DICE_MAX_BET.toLocaleString('en-US')+' Berries). Another rider then runs '+prefix+'dice accept.'};
   }
   if(!canPay(p,bet))return {error:'Not enough Berries. Pouch: '+Math.max(0,Number(p.coins)||0).toLocaleString('en-US')+'.'};
   db.minigames.dice[chat]={challenger:sender,bet,expiresAt:now+DICE_LOBBY_MS};
   return {opened:true,bet,challengerName:nameOf(p)};
  });
  if(result.error)return reply('🎲 '+result.error);
  if(result.cancelled)return reply('🏳️ Dice duel cancelled.');
  if(result.opened){
   return reply('🎲 *DICE DUEL OPEN*\n👤 Challenger: '+result.challengerName+'\n🪙 Bet: '+result.bet.toLocaleString('en-US')+' Berries\n➤ Another rider runs '+prefix+'dice accept.\n➤ Cancel: '+prefix+'dice cancel.\n⏳ Open for 2 minutes. Highest roll wins the pot; ties reroll. House cut: '+Math.round(DICE_CUT_RATE*100)+'%.');
  }
  const winnerLine=result.winner==='challenger'?result.challengerName+' (challenger)':result.opponentName+' (opponent)';
  return reply('🎲 *DICE DUEL RESULT*\n'+result.challengerName+': 🎲 '+result.a.join(' + ')+' = '+result.aTotal+'\n'+result.opponentName+': 🎲 '+result.b.join(' + ')+' = '+result.bTotal+'\n🏆 Winner: '+winnerLine+'\n🪙 Pot: '+result.pot.toLocaleString('en-US')+' Berries • House cut: '+result.cut.toLocaleString('en-US')+'\n💰 Prize: '+result.prize.toLocaleString('en-US')+' Berries\n👛 Pouch: '+result.challengerName+' '+result.challengerPouch.toLocaleString('en-US')+' • '+result.opponentName+' '+result.opponentPouch.toLocaleString('en-US'));
 }
};
