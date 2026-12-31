import {mythicalInfo,MYTHICALS} from '../lib/mythicals.js';
import {mythicalMoves} from '../lib/mythicals.js';
import {MOVE_TYPES} from '../lib/move-types.js';
import {safe} from '../lib/theme.js';

export default {
 name:'mythicalmoves',
 aliases:['mmoves','mythicalpool'],
 description:'View a Mythical Dragon move pool',
 async execute({args,reply,prefix}){
  const query=args.join(' ').trim();
  if(!query)return reply('🌌 Usage: '+prefix+'mythicalmoves <name>\nNames: '+MYTHICALS.map(m=>m.species).join(', '));
  const myth=mythicalInfo(query);
  if(!myth)return reply('Mythical not found: '+safe(query)+'. Use '+prefix+'mythicals.');
  const pool=mythicalMoves({species:myth.species,level:100});
  const lines=pool.map((move,i)=>{
   const meta=MOVE_TYPES[move.element]||MOVE_TYPES.normal;
   const tag=i<3?'START':i===15?'SIGNATURE':'LEARN';
   return '▸ ['+tag+'] '+safe(move.name)+'  '+meta.icon+' '+meta.label+'\n'+
    '   ⚔ PWR '+move.power+' • 🎯 ACC '+move.accuracy+'% • 🔋 PP '+move.maxPP;
  });
  return reply('✦ *MYTHICAL MOVE POOL • '+safe(myth.species)+'*\n'+
   'Moves: '+pool.length+' • Equipped slots: 4\n'+
   'Rule: no two equipped moves may share a move type. Duplicate rolls are rerolled.\n\n'+
   lines.join('\n')+'\n\n'+
   '━━━━━━━━━━ ✦ ━━━━━━━━━━\n'+
   'Power shown at level 100. Moves scale with dragon level.\n'+
   'Each Mythical learns a random four-move set with four different types.');
 }
};
