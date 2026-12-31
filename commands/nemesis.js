import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {ensureNemesis,nemesisCombatStats,nemesisTraitLine,startNemesisEncounter,NEMESIS_COOLDOWN_MS} from '../lib/nemesis.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);

export default {name:'nemesis',aliases:['rival','nemeses'],requiresStarter:true,description:'Track and hunt your Nemesis rival dragon',async execute({sender,reply,args,prefix,message}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help')return reply([
  '💢 *NEMESIS SYSTEM*','',
  'A wild dragon that defeats your party becomes your Nemesis. It remembers the battle and grows stronger each time it wins.',
  'A defeated wild dragon can also survive and return as your Nemesis.',
  'Hunt your Nemesis with '+prefix+'nemesis hunt, then begin the fight with '+prefix+'catch.',
  'Beating your Nemesis twice (or forcing it to flee) ends the rivalry. Each win gives Berries and a Soul Fragment.',
  'Your Nemesis is in hiding for '+Math.round(NEMESIS_COOLDOWN_MS/60000)+' minutes after a hunt.'
 ].join('\n'));
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 if(action==='hunt'||action==='fight'||action==='challenge'){
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   return startNemesisEncounter(p);
  });
  if(r.error)return reply('💢 *NEMESIS*\n'+r.error);
  const e=r.encounter;
  return reply([
   '💢 *YOUR NEMESIS HAS APPEARED!*','',
   '🐉 *'+clean(e.species)+'*  •  Lv '+e.level,
   'HP '+e.maxHp+'  •  ATK '+e.attack+'  •  DEF '+e.defense+'  •  SPD '+e.speed,
   nemesisTraitLine(r.nemesis),
   '',
   '⚔️ Begin the battle with '+prefix+'catch. Then use '+prefix+'battlefight <1-4>.',
   'Fleeing will not end the rivalry.'
  ].join('\n'));
 }
 if(action==='dismiss'||action==='release'||action==='clear'){
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   if(!ensureNemesis(p))return {error:'You have no Nemesis.'};
   const species=p.nemesis.species;
   delete p.nemesis;
   return {species};
  });
  if(r.error)return reply('💢 *NEMESIS*\n'+r.error);
  return reply('💢 You let your Nemesis '+clean(r.species)+' go. It will not return.');
 }
 const nemesis=ensureNemesis(p);
 const lines=['✧ ═══ ◈ 𝐍𝐄𝐌𝐄𝐒𝐈𝐒 ◈ ═══ ✧',''];
 if(!nemesis){
  lines.push('💢 Nemesis: none yet.','Lose a wild battle and the dragon that beat you will remember it.');
 }else{
  const stats=nemesisCombatStats(p);
  lines.push('💢 *'+clean(nemesis.species)+'* — Lv '+nemesis.level+'  •  '+clean(nemesis.dragonClass));
  lines.push('❤️ HP '+stats.maxHp+'  •  ⚔️ ATK '+stats.attack+'  •  🛡️ DEF '+stats.defense+'  •  ⚡ SPD '+stats.speed);
  lines.push('🏆 Victories vs you: '+nemesis.victories+'  •  Defeats by you: '+nemesis.defeats+'  •  Encounters: '+nemesis.encounters);
  lines.push('🧬 Traits: '+nemesisTraitLine(nemesis));
  lines.push('📜 Grudge: '+clean(nemesis.grudge||'Watching you'));
  lines.push('', '⌬ '+prefix+'nemesis hunt  ·  Hunt your Nemesis');
 }
 lines.push('⌬ '+prefix+'nemesis  •  '+prefix+'nemesis help');
 return reply(lines.join('\n'));
}};
