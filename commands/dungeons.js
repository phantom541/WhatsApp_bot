import {DUNGEONS} from '../lib/dungeons.js';

const GATE_STYLE=Object.freeze({
 blue:{icon:'🔷',title:'THE AZURE ABYSS',type:'MANA GATE',warning:'Unknown depths • Treasure signatures detected'},
 orange:{icon:'🟠',title:'THE INFERNAL CRUCIBLE',type:'VOLCANIC GATE',warning:'Extreme heat • Hostile presence detected'},
 red:{icon:'🔴',title:'THE BLOODFALL SANCTUM',type:'RED GATE',warning:'Crimson zone • Survival not guaranteed'},
 purple:{icon:'🟣',title:'THE VEILED DIMENSION',type:'ANOMALOUS GATE',warning:'Spatial distortion • Reality unstable'},
 black:{icon:'⚫',title:'THE OBSIDIAN NIGHTMARE',type:'ABYSSAL GATE',warning:'Dark zone • Proceed with caution'},
 'purple-black':{icon:'☯️',title:'THE ECLIPSE DOMAIN',type:'UNKNOWN GATE',warning:'Mana signature unclassified • Extreme caution'},\n green:{icon:'🟢',title:'THE VERDANT WILDS',type:'NATURE GATE',warning:'Living dungeon • Rooted predators detected'},\n silver:{icon:'⚪',title:'THE MOONFORGED KEEP',type:'SPECTRAL GATE',warning:'Frozen fortress • Ghostly hostiles detected'},\n gold:{icon:'🟡',title:'THE ETERNAL VAULT',type:'RELIC GATE',warning:'Ancient treasure • Guardian activity detected'},\n teal:{icon:'🌊',title:'THE TIDAL TRENCH',type:'OCEAN GATE',warning:'Crushing pressure • Deep-sea threats detected'},\n crimson:{icon:'🔴',title:'THE RIFTBLOOD DOMAIN',type:'ENDGAME GATE',warning:'Extreme threat • Hunter party recommended'}
});

export default {
 name:'dungeons',
 requiresStarter:true,
 description:'Hunter System: view all eleven dungeon gates',
 async execute({reply,prefix}) {
  const lines=Object.entries(DUNGEONS).map(([key,d],i)=>{
   const gate=GATE_STYLE[key]||{icon:'🌀',title:d.name.toUpperCase(),type:'UNKNOWN GATE',warning:'Threat assessment unavailable'};
   return [
    '✧ ── '+gate.icon+' 𝐆𝐀𝐓𝐄 0'+(i+1)+' / '+key.toUpperCase()+' ── ✧',
    '',
    '      ◈ *'+gate.title+'*',
    '',
    '🜂 CLASSIFICATION  /  '+gate.type,
    '🟢 STATUS  /  ACTIVE',
    '⚠️ THREAT SIGNAL  /  '+gate.warning,
    '',
    '🔮 _'+d.description+'_',
    '',
    '⌬ INSPECT  /  *'+prefix+'dungeon '+key+'*'
   ].join('\n');
  });
  return reply([
   '✧ ═══ ◈ 𝐂𝐎𝐂𝐎 : 𝐆𝐀𝐓𝐄 𝐍𝐄𝐗𝐔𝐒 ◈ ═══ ✧',
   '',
   '           🌀 𝐃𝐈𝐌𝐄𝐍𝐒𝐈𝐎𝐍𝐀𝐋 𝐑𝐈𝐅𝐓𝐒',
   '',
   '⚠️ Eleven gate signatures detected.',
   '🌌 Mana activity confirmed beyond each threshold.',
   '',
   '⌬ HUNTER, SELECT YOUR DESTINATION',
   '',
   '━━━━━━━━━━ ✦ ━━━━━━━━━━',
   '',
   lines.join('\n\n━━━━━━━━━━ ◈ ━━━━━━━━━━\n\n'),
   '',
   '━━━━━━━━━━ ✧ ━━━━━━━━━━',
   '',
   '📡 SYSTEM MESSAGE',
   '',
   '*Choose your gate, Hunter.*',
   '_The dungeon will not clear itself._'
  ].join('\n'));
 }
};
