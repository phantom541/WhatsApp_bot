import {mythicalInfo,MYTHICALS,MYTHICAL_MIN_LEVEL,MYTHICAL_MAX_LEVEL} from '../lib/mythicals.js';
import {combatStats} from '../lib/dragon-combat-profile.js';
import {safe} from '../lib/theme.js';
import {sendMythicalArtwork} from '../lib/mythical-artwork.js';

export default {
 name:'mythicalinfo',
 aliases:['minfo','mythical'],
 description:'View one Mythical Dragon species',
 async execute({args,reply,prefix,sock,message}){
  const query=args.join(' ').trim();
  if(!query)return reply('🌌 Usage: '+prefix+'mythicalinfo <name>\nNames: '+MYTHICALS.map(m=>m.species).join(', '));
  const myth=mythicalInfo(query);
  if(!myth)return reply('Mythical not found: '+safe(query)+'. Use '+prefix+'mythicals.');
  const stats=combatStats(myth.species,myth.dragonClass,100,5);
  const caption='✧ 𝐌𝐘𝐓𝐇𝐈𝐂𝐀𝐋 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ✧\n\n'+
   '🌟 *'+safe(myth.species)+'*\n'+
   'Class: '+safe(myth.mythicalClass)+(myth.independent?' (Independent)':'')+'\n'+
   'Rarity: '+myth.rarity+'  •  Tier '+myth.powerTier+'/5\n'+
   'Theme: '+safe(myth.theme)+'\n\n'+
   '✦ Passive: '+safe(myth.passive.name)+'\n'+
   '📜 '+safe(myth.passive.description)+'\n'+
   '🛡️ Ordinary attack resistance: '+Math.round((1-myth.passive.resist)*100)+'%\n'+
   '⚠️ Weakness: '+safe(myth.weakness)+'\n\n'+
   '📈 Level 100 stats\n'+
   '❤️ HP '+stats.maxHp+'  •  ⚔️ ATK '+stats.attack+'  •  🛡️ DEF '+stats.defense+'  •  ⚡ SPD '+stats.speed+'\n\n'+
   '🌍 Natural spawn: any region, level '+MYTHICAL_MIN_LEVEL+'–'+MYTHICAL_MAX_LEVEL+'\n'+
   '🎲 1 in 50,000 hunts  •  Move slots: 4\n'+
   'Moves: '+prefix+'mythicalmoves '+safe(myth.species);
  if(sock&&message&&await sendMythicalArtwork(sock,message.key.remoteJid,myth.species,caption,message))return;
  return reply(caption);
 }
};
