import {readDatabase} from '../lib/database.js';
import {ensureMoves,availableMoves} from '../lib/moves.js';
import {dragonProfile} from '../lib/dragon-combat-profile.js';
const clean=s=>String(s||'').replace(/[\\r\\n*_~`]/g,'').slice(0,80);
const bar=(n,max)=>'▰'.repeat(Math.max(1,Math.min(10,Math.round(n/max*10))))+'▱'.repeat(10-Math.max(1,Math.min(10,Math.round(n/max*10))));
export default {name:'moves',requiresStarter:true,description:'View moves and available replacements',async execute({sender,reply,prefix,args}){
 const p=(await readDatabase()).players[sender];const n=Number(args[0]||1);const d=p.dragons[n-1];
 if(!d)return reply('Dragon not found. See '+prefix+'dragons.');
 ensureMoves(d);const profile=dragonProfile(d.species,d.dragonClass);const colossal=!!(d.isColossus||d.rarity==='Colossus'||d.colossus);
 const moves=d.moves||[],limit=colossal?12:4;
 const title=colossal?'⟡ COLOSSUS ARSENAL ⟡':'⚔️ BATTLE LOADOUT';
 const head='╔════════════════════════════════╗\n║       '+title+'       ║\n╚════════════════════════════════╝\n\n🌌 *UNIT:* '+clean(d.species)+'\n✦ *LEVEL:* '+d.level+'  |  *CLASS:* '+clean(profile.label)+'\n🧬 *AFFINITY:* '+clean(profile.type)+'\n📦 *EQUIPPED:* '+moves.length+'/'+limit+' techniques\n\n━━━━━━━━━━ *TECHNIQUE MATRIX* ━━━━━━━━━━\n';
 const cards=moves.map((m,i)=>'\n╭─『 *'+String(i+1).padStart(2,'0')+'*  '+clean(m.name)+' 』\n│ '+clean(String(m.type).toUpperCase())+' TYPE  •  '+m.accuracy+'% HIT\n│ '+bar(m.power,105)+'  *PWR '+m.power+'*\n╰── ⚡ *COMMIT:* '+prefix+'battlefight '+(i+1)).join('\n');
 const footer='\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━\n🎮 *INPUT:* '+prefix+'battlefight <1-'+limit+'>\n'+(colossal?'👑 Colossus techniques are individually selectable.':'🐉 Four active techniques. Learn and replace moves as you level.')+'\n\n📚 *RESERVE TECHNIQUES*\n'+(availableMoves(d).map(m=>'▫ '+clean(m.name)+'  ·  PWR '+m.power+' / '+m.accuracy+'%').join('\n')||'No reserve techniques available.')+'\n\n_Use '+prefix+'remove --<equipped move name> within 60 seconds of unlocking a new move to replace one._';
 return reply(head+cards+footer);
}};