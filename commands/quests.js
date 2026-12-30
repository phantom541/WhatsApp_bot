import {readDatabase} from '../lib/database.js';
import {currentQuests,DAILY_QUESTS} from '../lib/quests.js';
export default {name:'quests',requiresStarter:true,description:'See daily rider challenges',async execute({sender,reply,prefix}){
 const p=(await readDatabase()).players[sender],q=currentQuests(p);
 return reply('📜 *Daily Quests*\n'+DAILY_QUESTS.map(task=>(q.claimed?.includes(task.id)?'✅ ':'▫️ ')+task.id+': '+Math.min(task.target,q[task.id]||0)+'/'+task.target+' — '+task.label+' | '+task.reward+' Berries').join('\n')+'\nClaim with '+prefix+'claimquest <id>');
}};
