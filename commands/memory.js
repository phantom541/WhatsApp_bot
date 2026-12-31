import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {createMemoryGame,flipMemory,MEMORY_DAILY_LIMIT,MEMORY_FAST_TRIES,MEMORY_MAX_TRIES,MEMORY_REWARDS,recordArcadeWin,todayKey} from '../lib/minigames.js';

const render=(game,reveal=[])=>{
 const matched=Array.isArray(game.matched)?game.matched:[];
 return [0,1].map(row=>[0,1,2].map(col=>{
  const i=row*3+col;
  return (i+1)+':'+((matched.includes(i)||reveal.includes(i))?game.cards[i]:'🂠');
 }).join('  ')).join('\n');
};

export default {
 name:'memory',
 aliases:['match','flip'],
 description:'Flip two cards at a time and match three dragon pairs within five tries',
 async execute({sender,reply,prefix,args}){
  const numbers=args.map(Number);
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   p.minigames||={};
   const today=todayKey();
   let game=p.minigames.memory;
   if(!game||game.date!==today)game=p.minigames.memory={date:today,plays:0};
   if(args.length===0){
    if(game.active)return {board:render(game),matched:game.matched?.length||0,attempts:game.attempts||0,plays:game.plays||0};
    if((Number(game.plays)||0)>=MEMORY_DAILY_LIMIT)return {error:'You already played '+MEMORY_DAILY_LIMIT+' memory games today. Come back tomorrow.'};
    Object.assign(game,createMemoryGame());
    game.plays=(Number(game.plays)||0)+1;
    return {started:true,board:render(game),plays:game.plays};
   }
   if(args.length!==2||!numbers.every(Number.isInteger)){
    return {error:'Usage: '+prefix+'memory to start, then '+prefix+'memory <card1> <card2> (1-6).'};
   }
   if(!game.active)return {error:'No active memory game. Start one with '+prefix+'memory.'};
   const flip=flipMemory(game,numbers[0],numbers[1]);
   if(flip.error)return flip;
   flip.board=render(game,[flip.a,flip.b]);
   flip.left=Math.max(0,MEMORY_MAX_TRIES-flip.attempts);
   flip.plays=game.plays||0;
   if(flip.complete){
    const credited=creditCurrency(p,flip.reward);
    if(credited.error)return credited;
    recordArcadeWin(p,'memory',flip.reward);
    flip.balance=credited.balance;
   }
   return flip;
  });
  if(result.error)return reply('🃏 '+result.error);
  if(result.started){
   return reply('🃏 *DRAGON MEMORY*\n\n'+result.board+'\n\nMatch 3 pairs in '+MEMORY_MAX_TRIES+' tries.\nFlip two cards: '+prefix+'memory 1 2\nReward: '+MEMORY_REWARDS.fast+' Berries in '+MEMORY_FAST_TRIES+' tries or fewer, '+MEMORY_REWARDS.slow+' Berries in '+MEMORY_MAX_TRIES+' tries.\nGames today: '+result.plays+' / '+MEMORY_DAILY_LIMIT);
  }
  if(result.board&&result.a===undefined){
   return reply('🃏 *DRAGON MEMORY* (in progress)\n\n'+result.board+'\n\nMatched: '+(result.matched/2)+' / 3 • Tries used: '+result.attempts+' / '+MEMORY_MAX_TRIES+'\nFlip two cards: '+prefix+'memory <card1> <card2>.');
  }
  const lines=['🃏 *DRAGON MEMORY*','',result.board,'',result.isMatch?'✅ Match!':'❌ Not a match.','Tries used: '+result.attempts+' / '+MEMORY_MAX_TRIES+' • Left: '+result.left];
  if(result.complete){
   lines.push('','🎉 All pairs matched in '+result.attempts+' tries!','🪙 Reward: +'+result.reward+' Berries.','👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries.');
   if((result.plays||0)>=MEMORY_DAILY_LIMIT)lines.push('Games today: '+result.plays+' / '+MEMORY_DAILY_LIMIT+'. Come back tomorrow.');
  }else if(result.failed){
   lines.push('','💥 Out of tries. The pairs were hidden.','Games today: '+(result.plays||0)+' / '+MEMORY_DAILY_LIMIT+'.');
  }else{
   lines.push('Flip again with '+prefix+'memory <card1> <card2>.');
  }
  return reply(lines.join('\n'));
 }
};
