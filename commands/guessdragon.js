import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {checkGuess,guessClues,guessReward,GUESS_COOLDOWN,GUESS_DURATION,GUESS_MAX_TRIES,GUESS_SPEED_WINDOW,pickGuessSpecies,recordArcadeWin} from '../lib/minigames.js';

const riddle=state=>[
 '🧩 *GUESS THE DRAGON*',
 '',
 ...guessClues(state.species).map(line=>'• '+line),
 '',
 'Name the species with '+state.prefix+'guessdragon <name>.',
 'Tries left: '+(GUESS_MAX_TRIES-(Number(state.tries)||0))+'. Time: 2 minutes.'
].join('\n');

export default {
 name:'guessdragon',
 aliases:['guess','identify'],
 description:'Guess a dragon species from three clues and win Berries',
 async execute({sender,reply,prefix,args}){
  const query=args.join(' ').trim();
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   p.minigames||={};
   const now=Date.now();
   let state=p.minigames.guess;
   const fresh=Boolean(state?.species)&&now-state.startedAt<=GUESS_DURATION;
   if(!query){
    if(fresh)return {riddle:{species:state.species,tries:state.tries,prefix}};
    if(state?.species)p.minigames.guess={last:state.species,nextAt:Number(state.nextAt)||0};
    const remaining=(Number(p.minigames.guess?.nextAt)||0)-now;
    if(remaining>0)return {error:'⏳ Guess the Dragon is on cooldown. Try again in '+Math.ceil(remaining/1000)+'s.'};
    const species=pickGuessSpecies(p.minigames.guess?.last);
    p.minigames.guess={species,last:species,startedAt:now,tries:0};
    return {riddle:{species,tries:0,prefix}};
   }
   if(!fresh){
    if(state?.species)p.minigames.guess={last:state.species,nextAt:now+GUESS_COOLDOWN};
    return {error:'No active riddle. Use '+prefix+'guessdragon to start one.'};
   }
   if(checkGuess(state.species,query)){
    const elapsed=now-state.startedAt,reward=guessReward(elapsed);
    const credited=creditCurrency(p,reward);
    if(credited.error)return credited;
    p.minigames.guess={last:state.species,nextAt:now+GUESS_COOLDOWN};
    recordArcadeWin(p,'guess',reward);
    return {won:true,species:state.species,reward,fast:elapsed<=GUESS_SPEED_WINDOW,balance:credited.balance};
   }
   const tries=(Number(state.tries)||0)+1;
   if(tries>=GUESS_MAX_TRIES){
    p.minigames.guess={last:state.species,nextAt:now+GUESS_COOLDOWN};
    return {lost:true,species:state.species};
   }
   state.tries=tries;
   return {wrong:true,left:GUESS_MAX_TRIES-tries};
  });
  if(result.error)return reply('🧩 '+result.error);
  if(result.riddle)return reply(riddle(result.riddle));
  if(result.wrong)return reply('❌ Not that dragon. Tries left: '+result.left+'.');
  if(result.lost)return reply('💥 Out of tries. The dragon was *'+result.species+'*.\nStart a new riddle with '+prefix+'guessdragon after a short cooldown.');
  return reply('🏆 Correct! It is *'+result.species+'*.\n🍓 Reward: +'+result.reward+' Berries'+(result.fast?' (fast answer bonus included)':'')+'.\n👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries.\nNext riddle: '+prefix+'guessdragon.');
 }
};
