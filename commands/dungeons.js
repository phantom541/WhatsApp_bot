import {DUNGEONS} from '../lib/dungeons.js';

const GATE_STYLE=Object.freeze({
 blue:{icon:'🔷',title:'THE AZURE ABYSS',type:'MANA GATE',warning:'Unknown depths • Treasure signatures detected'},
 orange:{icon:'🟠',title:'THE INFERNAL CRUCIBLE',type:'VOLCANIC GATE',warning:'Extreme heat • Hostile presence detected'},
 red:{icon:'🔴',title:'THE BLOODFALL SANCTUM',type:'RED GATE',warning:'Crimson zone • Survival not guaranteed'},
 purple:{icon:'🟣',title:'THE VEILED DIMENSION',type:'ANOMALOUS GATE',warning:'Spatial distortion • Reality unstable'},
 black:{icon:'⚫',title:'THE OBSIDIAN NIGHTMARE',type:'ABYSSAL GATE',warning:'Dark zone • Proceed with caution'},
 'purple-black':{icon:'☯️',title:'THE ECLIPSE DOMAIN',type:'UNKNOWN GATE',warning:'Mana signature unclassified • Extreme caution'},
 green:{icon:'🟢',title:'THE VERDANT WILDS',type:'NATURE GATE',warning:'Living dungeon • Rooted predators detected'},
 silver:{icon:'⚪',title:'THE MOONFORGED KEEP',type:'SPECTRAL GATE',warning:'Frozen fortress • Ghostly hostiles detected'},
 gold:{icon:'🟡',title:'THE ETERNAL VAULT',type:'RELIC GATE',warning:'Ancient treasure • Guardian activity detected'},
 teal:{icon:'🌊',title:'THE TIDAL TRENCH',type:'OCEAN GATE',warning:'Crushing pressure • Deep-sea threats detected'},
 crimson:{icon:'🔴',title:'THE RIFTBLOOD DOMAIN',type:'ENDGAME GATE',warning:'Extreme threat • Hunter party recommended'},
white:{icon:'⚪',title:'THE PALE SERAPHIM',type:'LIGHT GATE',warning:'Sacred frost • Seraphic guardians detected'},
azure:{icon:'🔹',title:'THE STORM CROWN',type:'STORM GATE',warning:'Lightning surge • Sky predators detected'},
bronze:{icon:'🟤',title:'THE ANCIENT ARENA',type:'RELIC GATE',warning:'Armored hostiles • Ancient battle magic detected'},
rose:{icon:'🌹',title:'THE CURSED GARDEN',type:'CURSED NATURE GATE',warning:'Toxic bloom • Thorned enemies detected'}
});

export default {
 name:'dungeons',
 requiresStarter:true,
 description:'Hunter System: view all fifteen dungeon gates',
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
   '⚠️ Fifteen gate signatures detected.',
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
