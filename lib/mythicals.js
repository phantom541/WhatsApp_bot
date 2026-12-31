// COCO Mythical Dragon class: ten extremely rare dragons that rival Colossal Beasts.
// Seven align with a standard class; three stand outside the seven-class system.
import {randomInt} from 'node:crypto';
import {MOVE_TYPES} from './move-types.js';
import {withDescription} from './move-descriptions.js';

// Natural encounter chance: 1 in 50,000 hunts across every region.
export const MYTHICAL_WILD_ODDS=50000;
export const MYTHICAL_MIN_LEVEL=18;
export const MYTHICAL_MAX_LEVEL=26;

// Ten new move types. "cosmic" already existed in the engine, so it is reused
// and "astral" is added so the expansion still adds ten genuinely new types.
export const MYTHICAL_MOVE_TYPES=Object.freeze(['temporal','gravity','dimensional','reality','entropy','origin','fate','arcane','null','astral']);
export const MYTHICAL_TYPE_CYCLE=Object.freeze(['cosmic',...MYTHICAL_MOVE_TYPES]);

const CLASS_META=Object.freeze({
 strike:{label:'Strike',emoji:'⚡'},stoker:{label:'Stoker',emoji:'🔥'},boulder:{label:'Boulder',emoji:'🪨'},
 mystery:{label:'Mystery',emoji:'🕵️'},tidal:{label:'Tidal',emoji:'🌊'},sharp:{label:'Sharp',emoji:'⚔️'},tracker:{label:'Tracker',emoji:'👃'}
});

const NAMES=Object.freeze({
 Astravolt:['Starfall Surge','Thunder Rift','Nova Breaker','Chrono Strike','Celestial Pulse','Volt Horizon','Astral Fang','Storm Singularity','Lumen Arc','Skyfall Lance','Comet Breaker','Rift Spark','Photon Rush','Eclipse Volt','Starforge Wing','Astra Final Flash'],
 Infernox:['Solar Cataclysm','Eternal Pyre','Plasma Burst','Ashen Rebirth','Helios Rupture','Furnace Heart','Sunflare Claw','Magma Comet','Blazing Orbit','Cinder Crown','Pyro Nova','Dawn Ignition','Ember Storm','Wildfire Echo','Solar Fang','Infernox Final Blaze'],
 Worldshatter:['Gravity Collapse','Worldsplitter','Meteor Prison','Core Detonation','Singularity Crush','Tectonic Roar','Planet Breaker','Crust Fang','Iron Orbit','Seismic Chain','Canyon Fall','Graviton Slam','Rockfall Halo','Continental Crash','Avalanche Core','Worldshatter Final Quake'],
 Eidolune:['Phantom Domain','Mirror Paradox','Dream Eater','Rift Mirage','Mind Eclipse','Illusion Crown','Veil of Echoes','Silent Labyrinth','Dusk Mirage','Thought Fracture','Dreamfall','Shade Mirror','Lunar Enigma','Hollow Vision','Whisper Rift','Eidolune Endless Dream'],
 Abyssara:['Abyssal Singularity','Tidal Paradox','Leviathan Grasp','Oceanic Rupture','Drown the Stars','Deep Pressure','Trench Coil','Blackwater Veil','Coral Guillotine','Maelstrom Eye','Seafloor Crush','Brine Comet','Riptide Crown','Sunken Spiral','Abyss Fang','Abyssara Final Tide'],
 Voidreaver:['Void Guillotine','Reality Rend','Fracture Edge','Entropy Slash','Rift Execution','Null Blade','Space Carver','Dimensional Scar','Hollow Edge','Reality Tear','Entropy Fang','Shadow Fracture','Void Needle','Rift Ripper','Galactic Cut','Voidreaver Final Sever'],
 Omniscale:['Fate Lock','Omniscient Sight','Destiny Break','Astral Pursuit','Probability Collapse','Thread of Fate','Future Fang','Star Gaze','Karma Pierce','Path Finder','Time Trace','Destiny Coil','Cosmic Eye','Certain Strike','Horizon Sight','Omniscale Final Verdict'],
 Primordrax:['Genesis Wave','Primordial Ruin','First Flame','Ancient Decree','Creations End','Origin Spark','Dawn of Scales','Elder Root','World Seed','First Roar','Primordial Fang','Genesis Crash','Ancient Pulse','Origin Flame','Titan Scale','Primordrax Final Genesis'],
 Aetherion:['Divine Judgement','Heavens Rupture','Sacred Ascension','Eternal Verdict','Aether Dominion','Holy Corona','Celestial Wing','Light of Judgement','Sanctum Fang','Ascendant Ray','Divine Orbit','Sacred Nova','Aether Chain','Heavenfall','Radiant Decree','Aetherion Final Judgement'],
 Nyxaroth:['Arcane Oblivion','Null Dimension','Hex of Eternity','Forbidden Equation','Abyssal Invocation','Rune Devour','Midnight Sigil','Arcane Fang','Occult Spiral','Forbidden Claw','Null Rune','Hexstorm','Eldritch Pulse','Shadow Equation','Dark Sigil','Nyxaroth Final Hex']
});

const ROSTER=[
 {species:'Astravolt',dragonClass:'strike',mythicalClass:'Strike',independent:false,theme:'Celestial lightning and cosmic energy.',passive:{name:'Voltaic Ascendancy',description:'Strikes first and takes less damage from ordinary attacks.',statModifiers:{spd:1.12},resist:0.15},weakness:'stone'},
 {species:'Infernox',dragonClass:'stoker',mythicalClass:'Stoker',independent:false,theme:'Primordial fire and solar combustion.',passive:{name:'Primordial Furnace',description:'Burns hotter than any mortal flame.',statModifiers:{atk:1.10},resist:0.15},weakness:'tide'},
 {species:'Worldshatter',dragonClass:'boulder',mythicalClass:'Boulder',independent:false,theme:'Gravity, tectonic force and planetary destruction.',passive:{name:'Planetary Core',description:'A living core of dense stone and gravity.',statModifiers:{hp:1.12,def:1.08},resist:0.15},weakness:'tide'},
 {species:'Eidolune',dragonClass:'mystery',mythicalClass:'Mystery',independent:false,theme:'Illusions and dimensional manipulation.',passive:{name:'Mirror Veil',description:'Illusions turn aside ordinary attacks.',statModifiers:{spd:1.08,def:1.05},resist:0.18},weakness:'metal'},
 {species:'Abyssara',dragonClass:'tidal',mythicalClass:'Tidal',independent:false,theme:'Deep-ocean pressure and spatial currents.',passive:{name:'Abyssal Pressure',description:'The weight of the deep sea crushes its foes.',statModifiers:{hp:1.10},resist:0.16},weakness:'storm'},
 {species:'Voidreaver',dragonClass:'sharp',mythicalClass:'Sharp',independent:false,theme:'Dimensional cutting and spatial fractures.',passive:{name:'Fracture Edge',description:'Every cut finds a weak point in space.',statModifiers:{atk:1.12},resist:0.15},weakness:'storm'},
 {species:'Omniscale',dragonClass:'tracker',mythicalClass:'Tracker',independent:false,theme:'Cosmic perception and fate tracking.',passive:{name:'Fate Thread',description:'Sees the path of every attack before it lands.',statModifiers:{spd:1.10,atk:1.05},resist:0.15},weakness:'ember'},
 {species:'Primordrax',dragonClass:'boulder',mythicalClass:'Primordial',independent:true,theme:'The original force behind creation.',passive:{name:'First Genesis',description:'An ancient force that endures all harm.',statModifiers:{hp:1.15,atk:1.06},resist:0.20},weakness:'tide'},
 {species:'Aetherion',dragonClass:'strike',mythicalClass:'Divine',independent:true,theme:'Divine authority and celestial power.',passive:{name:'Divine Aegis',description:'Sacred light shields it from mortal blows.',statModifiers:{def:1.12},resist:0.22},weakness:'stone'},
 {species:'Nyxaroth',dragonClass:'mystery',mythicalClass:'Arcane',independent:true,theme:'Forbidden magic and the unknown.',passive:{name:'Forbidden Equation',description:'Ancient magic sharpens every spell.',statModifiers:{atk:1.08,spd:1.06},resist:0.18},weakness:'venom'}
];

const ACCURACIES=[95,90,85,80,100,75,90,85,95,80,70,90,100,85,75,95];
const PPS=[16,14,12,10,8,12,14,16,10,8,12,14,10,8,6,5];

function poolFor(info,index){
 const cycle=MYTHICAL_TYPE_CYCLE,offset=(index*2)%cycle.length;
 return NAMES[info.species].map((name,i)=>{
  const signature=i===15;
  return Object.freeze({
   name,element:cycle[(offset+i)%cycle.length],
   power:signature?480:220+i*16,accuracy:ACCURACIES[i],pp:PPS[i],maxPP:PPS[i]
  });
 });
}

export const MYTHICALS=Object.freeze(ROSTER.map((entry,index)=>Object.freeze({
 ...entry,index,
 pokemonClass:entry.mythicalClass,
 classMeta:CLASS_META[entry.dragonClass],
 rarity:'Mythic',powerTier:5,origin:'Mythical',
 description:'Mythical '+entry.mythicalClass+' dragon. '+entry.theme,
 ability:entry.passive.name,
 moves:Object.freeze(poolFor(entry,index))
})));

const normalize=value=>String(value??'').trim().replace(/^(ascended|elder|primal)\s+/i,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
const BY_NAME=new Map(MYTHICALS.map(entry=>[normalize(entry.species),entry]));
export function mythicalInfo(name){return BY_NAME.get(normalize(name))||null;}
export function isMythicalSpecies(name){return Boolean(mythicalInfo(name));}

// Entries spread into the main dragon catalog.
export const MYTHICAL_SPECIES_ENTRIES=Object.freeze(MYTHICALS.map(entry=>Object.freeze({
 species:entry.species,dragonClass:entry.dragonClass,origin:'Mythical',rarity:'Mythic',powerTier:5,
 mythical:true,mythicalClass:entry.mythicalClass,independent:entry.independent,theme:entry.theme,
 ability:entry.passive.name,description:entry.description
})));

// Sixteen move definitions for one Mythical, scaled by dragon level so a
// level 100 Mythical rivals a Colossus without making low-level spawns unfair.
export function mythicalMoves(d){
 const myth=mythicalInfo(d?.species);if(!myth)return null;
 const level=Math.max(1,Math.min(100,Math.floor(Number(d?.level)||1)));
 const scale=0.25+0.75*(level/100);
 return myth.moves.map(base=>{
  const meta=MOVE_TYPES[base.element]||MOVE_TYPES.normal;
  return withDescription({
   name:base.name,element:base.element,type:meta.combat,mythical:true,
   power:Math.max(8,Math.round(base.power*scale)),accuracy:base.accuracy,
   pp:base.maxPP,maxPP:base.maxPP,description:meta.line
  });
 });
}

// Roll four moves with four different move types. A duplicate type triggers a
// new roll. A deterministic fallback guarantees four moves if the RNG stalls.
export function rollMythicalMoves(d,rng=size=>randomInt(size)){
 const pool=mythicalMoves(d);if(!pool)return [];
 const picked=[],used=new Set(),names=new Set();
 const tryAdd=move=>{if(!move||picked.length>=4||used.has(move.element)||names.has(move.name))return false;picked.push({...move});used.add(move.element);names.add(move.name);return true;};
 for(let attempt=0;attempt<pool.length*24&&picked.length<4;attempt++)tryAdd(pool[rng(pool.length)]);
 if(picked.length<4)for(const move of pool){if(picked.length>=4)break;tryAdd(move);}
 return picked;
}

// Four strongest moves that keep four different move types. Creator spawns and
// gifts use this loadout instead of a random roll.
export function topMythicalMoves(d){
 const pool=mythicalMoves(d)||[];
 const picked=[],used=new Set();
 for(const move of [...pool].sort((a,b)=>b.power-a.power)){
  if(picked.length>=4)break;
  if(used.has(move.element))continue;
  picked.push({...move});used.add(move.element);
 }
 return picked;
}

// True when a Mythical already has another equipped move with the same type.
export function mythicalTypeConflict(dragon,move,ignoreSlot=-1){
 if(!isMythicalSpecies(dragon?.species)||!move)return false;
 return (dragon.moves||[]).some((other,index)=>index!==ignoreSlot&&other&&other.element===move.element);
}

export function recordMythicalAcquisition(dragon,source,actor,now=Date.now()){
 if(!dragon)return null;
 if(!Array.isArray(dragon.acquisitionHistory))dragon.acquisitionHistory=[];
 const entry={type:source,by:actor||null,at:new Date(now).toISOString()};
 dragon.acquisitionHistory.push(entry);
 return entry;
}
