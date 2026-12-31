import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {PERSONALITIES,ensurePersonality,personalityOf,personalityLine} from '../lib/personality.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);

export default {name:'personality',aliases:['personalities','nature','natures'],requiresStarter:true,description:'View the dynamic personality of each dragon',async execute({sender,reply,args,prefix}){
 const slot=Number(args[0]);
 if(actionHelp(args[0]))return reply(['🧠 *DRAGON PERSONALITIES*','',...Object.values(PERSONALITIES).map(p=>'┃ '+p.icon+' *'+p.name+'* — '+p.description),'','Every dragon gets one personality from its species and ID. Two dragons of the same species can differ.','Use '+prefix+'personality to list your party.'].join('\n'));
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];
  if(!p)return {error:'Register first with '+prefix+'register.'};
  ensureCollection(p);
  if(Number.isInteger(slot)&&slot>=1&&slot<=6){
   const dragon=partyDragon(p,slot);
   if(!dragon)return {error:'That party slot is empty.'};
   ensurePersonality(dragon);
   return {single:true,slot,species:dragon.species,personality:personalityOf(dragon),line:personalityLine(dragon),level:dragon.level};
  }
  const rows=[];
  for(let s=1;s<=6;s++){
   const dragon=partyDragon(p,s);
   if(!dragon)continue;
   ensurePersonality(dragon);
   const personality=personalityOf(dragon);
   rows.push({slot:s,species:dragon.species,personality});
  }
  return {rows};
 });
 if(r.error)return reply('🧠 *PERSONALITY*\n'+r.error);
 if(r.single)return reply(['✧ ═══ ◈ 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐋𝐈𝐓𝐘 ◈ ═══ ✧','','🐉 *'+clean(r.species)+'* — Lv '+r.level,r.line].join('\n'));
 if(!r.rows.length)return reply('Your party is empty. Add a dragon first.');
 const lines=['✧ ═══ ◈ 𝐏𝐄𝐑𝐒𝐎𝐍𝐀𝐋𝐈𝐓𝐈𝐄𝐒 ◈ ═══ ✧',''];
 for(const row of r.rows)lines.push('┃ '+row.slot+'. '+clean(row.species)+' — '+row.personality.icon+' *'+row.personality.name+'* ('+row.personality.description+')');
 lines.push('','⌬ '+prefix+'personality <slot>  •  '+prefix+'personality help');
 return reply(lines.join('\n'));
}};

function actionHelp(value){
 const action=String(value||'').toLowerCase();
 return action==='help'||action==='list'||action==='effects';
}
