import {REGIONS} from '../lib/regions.js';
import {DRAGON_CLASSES,ALPHA_DRAGON_CLASS} from '../lib/dragons.js';

const REGION_ICONS={
 berk:'🏔️',
 forest:'🌲',
 volcano:'🌋',
 ocean:'🌊',
 storm:'⚡',
 ruins:'🏛️',
 sanctuary:'🌿'
};

export default {
 name:'regions',
 requiresStarter:true,
 description:'Explore the seven hunting regions',
 async execute({reply,prefix}){
  const entries=Object.entries(REGIONS).map(([key,region])=>{
   const cls=DRAGON_CLASSES[region.classes[0]];
   return REGION_ICONS[key]+' *'+region.name+'*\n   '+key+'  •  Levels '+region.minLevel+'-'+region.maxLevel+'\n   '+cls.emoji+' Assigned class: '+cls.label;
  });

  const message=`✧ ═══ 🗺️ 𝐇𝐔𝐍𝐓𝐈𝐍𝐆 𝐑𝐄𝐆𝐈𝐎𝐍𝐒 🗺️ ═══ ✧
          𝐄𝐗𝐏𝐋𝐎𝐑𝐄 𝐓𝐇𝐄 𝐖𝐈𝐋𝐃
━━━━━━━━━━━━━━━━━━

${entries.join('\n\n')}

━━━━━━━━━━━━━━━━━━
🧭 *TRAVEL*
• ${prefix}travel <region>  | Choose a destination
• ${prefix}travel random  | Random-region hunts

🌿 Normal hunts select a random region unless you choose one.
🐉 Each region only spawns its assigned dragon class.
👑 '+ALPHA_DRAGON_CLASS.emoji+' Alpha-class dragons have no home region and can appear in any region.`;

  return reply(message);
 }
};
