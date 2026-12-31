import {readDatabase} from '../lib/database.js';
import {REPUTATION_TRACKS,reputationOf,reputationSummary,reputationRank,nextReputationRank} from '../lib/reputation.js';

export default {
 name:'reputation',aliases:['rep','renown'],description:'View your rider reputation tracks',
 async execute({sender,reply,prefix}){
  const p=(await readDatabase()).players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  const rep=reputationOf(p);
  const lines=Object.entries(REPUTATION_TRACKS).map(([key,track])=>{
   const value=rep[key]||0,rank=reputationRank(value).name,next=nextReputationRank(value);
   return track.icon+' *'+track.name+'*: '+value+'  •  '+rank+(next?'  ('+next.remaining+' to '+next.name+')':'  (top rank)')+'\n   _'+track.description+'_';
  });
  return reply('🎖️ *RIDER REPUTATION*\n\n'+lines.join('\n\n')+'\n\n_Reputation grows automatically from play._');
 }
};
