import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {currentQuests,questById} from '../lib/quests.js';
export default {name:'claimquest',requiresStarter:true,description:'Claim completed daily quest rewards',async execute({sender,reply,args,prefix}){
 const id=(args[0]||'').toLowerCase(),task=questById(id);
 if(!task)return reply('Usage: '+prefix+'claimquest hunt|catch|win|types|strongwin');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],q=currentQuests(p);
  if((q[id]||0)<task.target)return {error:'Quest not yet completed.'};
  if(q.claimed?.includes(id))return {error:'Reward already claimed.'};
  const credited=creditCurrency(p,task.reward);
  if(credited.error)return credited;
  q.claimed??=[];q.claimed.push(id);return {coins:task.reward};
 });
 return reply(r.error||'🏆 Quest reward: +'+r.coins+' Berries!');
}};
