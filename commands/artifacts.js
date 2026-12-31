import {readDatabase,updateDatabase} from '../lib/database.js';
import {ARTIFACTS,ARTIFACT_IDS,ARTIFACT_LIMIT,artifactBonuses,ensureArtifacts,equipArtifact,unequipArtifact} from '../lib/artifacts.js';

const pct=value=>Math.round((Number(value)||0)*100)+'%';

export default {
 name:'artifacts',aliases:['artifact','relics'],description:'View and equip ancient artifacts',
 async execute({sender,args,reply,prefix}){
  const action=(args[0]||'').toLowerCase();
  if(action==='equip'||action==='unequip'){
   const query=args.slice(1).join(' ').trim();
   if(!query)return reply('Usage: '+prefix+'artifacts '+action+' <name|id>');
   const r=await updateDatabase(db=>{
    const p=db.players?.[sender];
    if(!p)return {error:'Register first with '+prefix+'register.'};
    return action==='equip'?equipArtifact(p,query):unequipArtifact(p,query);
   });
   if(r.error)return reply('🗿 '+r.error);
   return reply('🗿 '+(action==='equip'?'Equipped':'Unequipped')+' '+r.artifact.icon+' *'+r.artifact.name+'*.'+'\nEquipped: '+r.equipped.length+'/'+ARTIFACT_LIMIT+'.');
  }
  const p=(await readDatabase()).players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  const state=ensureArtifacts(p),bonuses=artifactBonuses(p);
  const bonusLine=['attack','defense','speed'].map(stat=>'+'+pct(bonuses[stat])+' '+stat).join('  •  ');
  const lines=ARTIFACT_IDS.map(id=>{
   const item=ARTIFACTS[id];
   const mark=state.equipped.includes(id)?'✅':state.owned.includes(id)?'📦':'🔒';
   return mark+' *'+item.name+'* (`'+id+'`) — '+item.description;
  });
  return reply([
   '🗿 *ANCIENT ARTIFACTS*',
   'Equipped: '+state.equipped.length+'/'+ARTIFACT_LIMIT,
   'Active bonus: '+bonusLine,
   '',
   ...lines,
   '',
   '✅ equipped  •  📦 owned  •  🔒 not found yet',
   'Equip: '+prefix+'artifacts equip <name|id>',
   'Unequip: '+prefix+'artifacts unequip <name|id>'
  ].join('\n'));
 }
};
