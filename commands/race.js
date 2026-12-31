import {randomInt} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {groupId} from '../lib/world-events.js';
import {QUESTIONS} from './trivia.js';
import {RACE_DURATION,RACE_MAX_WINNERS,RACE_PLACES,raceReward,recordArcadeWin} from '../lib/minigames.js';

const questionText=(index,prefix)=>[
 '🏁 *SPEED QUIZ RACE*',
 '━━━━━━━━━━━━━━━━',
 QUESTIONS[index].q,
 ...QUESTIONS[index].options.map((option,i)=>(i+1)+'. '+option),
 '━━━━━━━━━━━━━━━━',
 'Answer with '+prefix+'race 1, 2 or 3. You have 2 minutes.',
 'First '+RACE_MAX_WINNERS+' correct answers win '+RACE_PLACES.join(', ')+' Berries.'
].join('\n');

export default {
 name:'race',
 aliases:['speedquiz','quizrace'],
 description:'Group speed quiz: first three correct answers win Berries',
 async execute({sender,reply,prefix,args,message}){
  const group=groupId(message?.key?.remoteJid);
  if(!group)return reply('🏁 Speed Quiz runs in WhatsApp groups only.');
  const choice=args.length?Number(args[0]):null;
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   db.minigames||={};
   db.minigames.race||={};
   const now=Date.now();
   const race=db.minigames.race[group];
   const active=Boolean(race)&&now-race.startedAt<=RACE_DURATION&&race.winners.length<RACE_MAX_WINNERS;
   if(choice===null){
    if(active)return {question:race.questionIndex};
    let index=randomInt(QUESTIONS.length);
    for(let tries=0;tries<8&&QUESTIONS.length>1&&index===race?.questionIndex;tries++)index=randomInt(QUESTIONS.length);
    db.minigames.race[group]={questionIndex:index,startedAt:now,winners:[],wrong:[]};
    return {question:index};
   }
   if(!active)return {error:'No active race. Start one with '+prefix+'race.'};
   if(!Number.isInteger(choice)||choice<1||choice>3)return {error:'Answer with '+prefix+'race 1, 2 or 3.'};
   if(race.winners.some(entry=>entry.player===sender))return {error:'You already placed in this race.'};
   if(race.wrong.includes(sender))return {error:'You already answered wrong in this race.'};
   if(choice!==QUESTIONS[race.questionIndex].answer){race.wrong.push(sender);return {wrong:true};}
   const place=race.winners.length+1,reward=raceReward(place);
   const credited=creditCurrency(p,reward);
   if(credited.error)return credited;
   recordArcadeWin(p,'race',reward);
   race.winners.push({player:sender,place,reward});
   return {correct:true,place,reward,balance:credited.balance,done:race.winners.length>=RACE_MAX_WINNERS};
  });
  if(result.error)return reply('🏁 '+result.error);
  if(result.question!==undefined)return reply(questionText(result.question,prefix));
  if(result.wrong)return reply('❌ Wrong answer. You cannot answer again in this race.');
  return reply('🏁 Correct answer! Place #'+result.place+': +'+result.reward+' Berries.\n👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries.'+(result.done?'\n🏆 Race finished. Start a new one with '+prefix+'race.':'\nNext places are still open: answer with '+prefix+'race 1, 2 or 3.'));
 }
};
