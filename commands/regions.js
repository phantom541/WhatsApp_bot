import {REGIONS} from '../lib/regions.js';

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
  const entries=Object.entries(REGIONS).map(([key,region])=>
   REGION_ICONS[key]+' *'+region.name+'*\n   '+key+'  •  Levels '+region.minLevel+'-'+region.maxLevel
  );

  const message=`✧ ═══ 🗺️ 𝐇𝐔𝐍𝐓𝐈𝐍𝐆 𝐑𝐄𝐆𝐈𝐎𝐍𝐒 🗺️ ═══ ✧
          𝐄𝐗𝐏𝐋𝐎𝐑𝐄 𝐓𝐇𝐄 𝐖𝐈𝐋𝐃
━━━━━━━━━━━━━━━━━━

${entries.join('\n\n')}

━━━━━━━━━━━━━━━━━━
🧭 *TRAVEL*
• ${prefix}travel <region>  | Choose a destination
• ${prefix}travel random  | Random-region hunts

🌿 Normal hunts select a random region unless you choose one.
🐉 Each region has its own dragon habitat and spawn pool.`;

  return reply(message);
 }
};
