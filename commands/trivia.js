import {updateDatabase} from '../lib/database.js';
import {roleRank,roleOf} from '../lib/roles.js';
const QUESTIONS=[
 {q:'Which dragon class is known for powerful fire?',a:['Stoker','Boulder','Tidal'],correct:0},
 {q:'Which resource is used to evolve eligible dragons?',a:['Evolution stone','Wood','Coins only'],correct:0},
 {q:'How many dragons can a rider keep in their party?',a:['4','6','8'],correct:1}
];
const COOLDOWN=120000;
export default {name:'trivia',description:'Play a dragon knowledge mini-game',async execute({sender,args,reply,prefix,phone}){
 const result=await updateDatabase(db=>{
  const p=db.players[sender],now=Date.now(),role=roleOf(db,phone);
  if(args[0]){
   const answer=Number(args[0])-1,question=p.triviaQuestion;
   if(!question)return {error:'Start a round with '+prefix+'trivia first.'};
   p.triviaQuestion=null;
   if(answer===question.correct){p.coins=(p.coins||0)+25;return {text:'Correct! +25 coins.'};}
   return {text:'Not quite. The answer was '+question.a[question.correct]+'.'};
  }
  if(roleRank(role)<2){const wait=COOLDOWN-(now-(p.lastTriviaAt||0));if(wait>0)return {error:'Next trivia round in '+Math.ceil(wait/1000)+' seconds.'};}
  const question=QUESTIONS[Math.floor(Math.random()*QUESTIONS.length)];
  p.triviaQuestion=question;p.lastTriviaAt=now;
  return {text:'🧠 '+question.q+'\n'+question.a.map((a,i)=>(i+1)+'. '+a).join('\n')+'\nAnswer with '+prefix+'trivia 1, 2 or 3.'};
 });
 return reply(result.error||result.text);
}};