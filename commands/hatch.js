import {updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {hatchEggs} from '../lib/genetics.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,50);

export default {name:'hatch',aliases:['eggs'],requiresStarter:true,description:'Hatch ready breeding eggs',async execute({sender,reply,prefix}){
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];
  if(!p)return {error:'Register first with '+prefix+'register.'};
  ensureCollection(p);
  return hatchEggs(p);
 });
 if(r.error)return reply('🥚 *HATCHING*\n'+r.error);
 const lines=['✧ ═══ ◈ 𝐄𝐆𝐆𝐒 𝐇𝐀𝐓𝐂𝐇𝐄𝐃 ◈ ═══ ✧',''];
 for(const entry of r.hatched){
  lines.push('🐉 *'+clean(entry.species)+'* — Lv '+entry.level+' • Class '+entry.dragonClass);
  lines.push('   Trait: '+entry.trait+'  •  '+entry.destination);
  lines.push('   Genes: '+['attack','defense','speed'].map(k=>k.slice(0,3).toUpperCase()+' '+(entry.genome[k]>=0?'+':'')+entry.genome[k]).join(' • '));
  if(entry.mutation)lines.push('   '+entry.mutation.icon+' Mutation: *'+entry.mutation.name+'* ('+entry.mutation.description+')');
 }
 lines.push('','🥚 Eggs left: '+r.eggsLeft);
 return reply(lines.join('\n'));
}};
