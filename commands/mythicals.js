import {MYTHICALS,MYTHICAL_WILD_ODDS,MYTHICAL_MIN_LEVEL,MYTHICAL_MAX_LEVEL} from '../lib/mythicals.js';
import {safe} from '../lib/theme.js';

export default {
 name:'mythicals',
 aliases:['mythicalcatalog','mythicalroster'],
 description:'View the ten Mythical Dragons',
 async execute({reply,prefix}){
  const rows=MYTHICALS.map((m,i)=>'〔 '+String(i+1).padStart(2,'0')+' 〕 🌟 *'+safe(m.species)+'*\n'+
   'Class: '+safe(m.mythicalClass)+(m.independent?' (Independent)':'')+'\n'+
   'Theme: '+safe(m.theme)+'\n'+
   'Passive: '+safe(m.passive.name)+'\n'+
   'Weakness: '+safe(m.weakness));
  return reply('✧ ═══ ◈ 𝐓𝐇𝐄 𝐓𝐄𝐍 𝐌𝐘𝐓𝐇𝐈𝐂𝐀𝐋𝐒 ◈ ═══ ✧\n\n'+
   rows.join('\n\n◈ ─────── ◈\n\n')+
   '\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n'+
   '🌍 Natural spawn: any region, level '+MYTHICAL_MIN_LEVEL+'–'+MYTHICAL_MAX_LEVEL+'\n'+
   '🎲 Chance: 1 in '+MYTHICAL_WILD_ODDS.toLocaleString('en-US')+' hunts\n'+
   '🔒 Manual spawn and gifts: Creator only\n\n'+
   'Info: '+prefix+'mythicalinfo <name>\n'+
   'Moves: '+prefix+'mythicalmoves <name>');
 }
};
