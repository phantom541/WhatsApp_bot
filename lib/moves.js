import {colossusMoves} from './colossus-moves.js';
import {dragonProfile,speciesHash,TYPES} from './dragon-combat-profile.js';
// Sixteen distinct techniques per species. Each one carries power, accuracy, and affinity.
const THEMES={
 strike:['Pulse Needle','Skyflash','Aftershock','Voltage Fang','Cloud Step','Surge Claw','Circuit Break','Bolt Spear','Arc Dive','Static Snare','Thundercrest','Cyclone Rush','Stormpiercer','Charged Mirage','Tempest Collapse','Cataclysm'],
 stoker:['Cinder Flick','Coal Breath','Searing Swipe','Ash Spiral','Flare Lash','Blazing Veil','Ember Barrage','Furnace Howl','Pyre Spiral','Molten Bite','Heatwave Crash','Wildfire Rush','Ignition Crest','Solar Furnace','Infernal Bloom','Eruption'],
 boulder:['Pebble Flick','Ridge Slam','Crag Shield','Granite Crush','Dustfront','Stone Snare','Mountain Drop','Iron Hide','Faultline','Obsidian Spike','Meteor Jaw','Bastion Break','Seismic Roar','Buried Avalanche','Monolith Fall','Worldsplitter'],
 mystery:['Gloom Touch','Illusion Step','Spectral Nudge','Nightfall Veil','Whisper Sting','Phantom Snare','Rune Echo','Veil Break','Dusk Pierce','Mirror Coil','Hex Pulse','Nightmare Gaze','Eclipse Fang','Haunting Spiral','Void Shroud','Abyssal Silence'],
 tidal:['Spray Jet','Reef Rake','Current Lash','Undertow','Pressure Drop','Brine Spear','Riptide Shift','Tidal Hammer','Abyss Pulse','Whirlpool Trap','Wavebreaker','Trench Surge','Deepwater Crush','Maelstrom Roar','Oceanic Vortex','Leviathan Wake'],
 sharp:['Pinprick','Quill Flurry','Feather Slice','Razor Slice','Hook Talon','Spine Sweep','Glass Edge','Precision Dive','Scythe Arc','Blade Cyclone','Thorn Ambush','Severing Gust','Silver Barrage','Needle Storm','Saber Tempest','Thousand Cuts'],
 tracker:['Scent Dart','Prowler Step','Trail Scratch','Thicket Sting','Ambush Claw','Hunting Cry','Briar Snare','Stalking Leap','Pack Rush','Predator Bite','Fernlash','Night Trail','Feral Cyclone','Wild Hunt','Hunter Eclipse','Apex Pursuit']
};
const classTypes={strike:'storm',stoker:'ember',boulder:'stone',mystery:'shadow',tidal:'tide',sharp:'metal',tracker:'bloom'};
const SPECIES_TECHNIQUES=[
 ['Moonlit Pounce','Phantom Wingbeat','Starfall Dive','Silent Gale','Eclipse Dash','Aurora Talon','Skyglass Feint','Night Comet','Duskbreaker','Mirage Spiral','Voidstep Rush','Celestial Rend','Dreamstorm','Lunar Collapse','Astral Tempest','Eventide Nova'],
 ['Magma Vein','Cinder Crown','Ashen Whirl','Furnace Pulse','Scorching Wake','Ember Lance','Pyroclast Surge','Molten Halo','Flarequake','Searing Orbit','Wildfire Spiral','Inferno Bloom','Solar Rupture','Caldera Roar','Phoenix Burst','Worldfire'],
 ['Glacier Fang','Frostbound Crash','Crystal Breath','Winter Shroud','Rimeclaw','Hailstorm Break','Permafrost Guard','Snowblind Rush','Icicle Barrage','Frozen Rift','Whiteout Spiral','Polar Vortex','Glacial Roar','Froststar Impact','Avalanche Crown','Absolute Zero'],
 ['Tideglass Wave','Deep Current','Reefbreaker','Brine Veil','Undertow Fang','Coral Lance','Abyssal Pulse','Saltwind Rush','Trenchquake','Whirlpool Crown','Leviathan Surge','Seafloor Split','Maelstrom Veil','Oceanfall','Blackwater Roar','Tidal Eclipse'],
 ['Ironwing Sweep','Steel Quill','Razor Circuit','Shardstorm','Chrome Talon','Edgeflash','Metallic Spiral','Saber Dive','Blade Halo','Silverline Rush','Piercing Crescendo','Iron Tempest','Prism Cut','Armorbreak','Hundredfold Slash','Final Sever'],
 ['Venom Bloom','Toxic Mirage','Briar Ambush','Wildroot Snare','Thornwake','Feral Pulse','Predator Mark','Jungle Spiral','Nightshade Bite','Vinebreaker','Savage Pollen','Greenfang Rush','Hunter’s Eclipse','Razorleaf Storm','Overgrowth Crash','Apex Stalk'],
 ['Thundercoil','Static Mirage','Voltclaw Rush','Stormglass Lance','Lightning Veil','Skybreaker Pulse','Arcflash Dive','Tempest Fang','Thunderhead Crash','Charged Horizon','Cyclone Circuit','Stormfront Nova','Boltstorm Crown','Heavenstrike','Supercell Burst','Ragnarok Current'],
 ['Rune Echo','Spectral Chain','Hexflare','Soulwind','Gloomfire','Wraithstep','Phantom Orbit','Dreamsnare','Mystic Fracture','Twilight Pulse','Enigma Burst','Haunted Spiral','Oblivion Mark','Ethereal Roar','Black Sun','Unmade Horizon'],
 ['Boulderheart Slam','Faultline Rush','Granite Bloom','Obsidian Fang','Stonewake','Quakeguard','Meteor Hide','Cragstorm','Mountain Breaker','Dustveil Crash','Titanfall','Riftstone Pulse','Earthshatter Crown','Worldsplitter','Continental Roar','Bedrock Cataclysm'],
 ['Sonic Rift','Echo Fang','Resonance Wave','Shatternote','Vibration Lance','Pulsebreaker','Soundveil','Harmonic Crash','Thunderdrum Spiral','Rumbleburst','Frequency Shift','Screech Nova','Deep Resonance','Skyquake Anthem','Silence Shatter','Final Crescendo']
];

const ALPHA_DRAGON_MOVES=[
 {name:'Alpha Cataclysm',power:420,accuracy:100,type:'storm',pp:5,maxPP:5},
 {name:'Dominion Breaker',power:360,accuracy:100,type:'shadow',pp:6,maxPP:6},
 {name:'Apex Devastation',power:320,accuracy:95,type:'stone',pp:8,maxPP:8},
 {name:'Celestial Rupture',power:280,accuracy:100,type:'storm',pp:10,maxPP:10},
 {name:'Primal Overload',power:250,accuracy:100,type:'ember',pp:10,maxPP:10},
 {name:'Voidstorm Fang',power:230,accuracy:95,type:'shadow',pp:12,maxPP:12},
 {name:'Titan Breaker',power:220,accuracy:90,type:'stone',pp:10,maxPP:10},
 {name:'Alpha Regeneration',power:210,accuracy:90,type:'bloom',pp:6,maxPP:6},
 {name:'Eclipse Rupture',power:205,accuracy:85,type:'shadow',pp:8,maxPP:8},
 {name:'Storm Crown',power:200,accuracy:95,type:'storm',pp:8,maxPP:8},
 {name:'Abyssal Verdict',power:195,accuracy:90,type:'shadow',pp:9,maxPP:9},
 {name:'Worldshaper Pulse',power:190,accuracy:85,type:'stone',pp:10,maxPP:10},
 {name:'Infernal Dominion',power:185,accuracy:90,type:'ember',pp:10,maxPP:10},
 {name:'Tempest Sovereign',power:180,accuracy:80,type:'storm',pp:12,maxPP:12},
 {name:'Primal Starfall',power:175,accuracy:85,type:'bloom',pp:12,maxPP:12},
 {name:'Alpha Ascension',power:170,accuracy:100,type:'storm',pp:5,maxPP:5}
];
const accents=['venom','frost','shadow','metal','storm','bloom','tide','ember','stone'];
export const MOVE_NAMES=['Quick Strike','Wing Slash','Tail Whip','Dragon Breath','Sky Dive','Claw Rush','Iron Guard','Sonic Blast','Fury Charge','Flame Burst','Rock Crush','Tidal Wave','Razor Storm','Shadow Strike','Thunder Crash','Legendary Roar'];
export const MOVE_POOL=MOVE_NAMES.map((name,i)=>({name,power:8+i*2,accuracy:90,type:accents[i%accents.length]}));
const ACCURACIES=[65,70,75,80,85,90,95,100];
const klass=d=>String(d?.dragonClass||d?.element||'').toLowerCase();
export function movesForClass(dragonClass){
 const key=String(dragonClass||'').toLowerCase();
 return (THEMES[key]||THEMES.mystery).slice(0,4).map((name,i)=>({name,power:10+i*4,accuracy:96-i*4,type:classTypes[key]||'shadow'}));
}
export function speciesMoves(d){
 const colossal=colossusMoves(d);if(colossal)return colossal.map(m=>({...m}));
 if(String(d?.species||'').trim()==='Alpha Dragon')return ALPHA_DRAGON_MOVES.map(m=>({...m}));
 const species=String(d?.species||'Dragon'),cls=klass(d),p=dragonProfile(species,cls),hash=speciesHash(species);
 const bank=SPECIES_TECHNIQUES[hash%SPECIES_TECHNIQUES.length];
 const words=Array.from({length:16},(_,i)=>bank[(i*5+Math.floor(hash/11)%16)%16]);
 const statModifier={colossus:0.47,bastion:0.55,glass:1.34,sprinter:1.06,artillery:1.5,trickster:0.77,balanced:1,apex:2.4}[p.role];
 const tier=Math.max(1,Math.min(5,Number(d?.powerTier)||1));
 return words.map((phrase,i)=>{
  const special=i===15;
  const rotated=words[i];
  const type=i%5===4?TYPES[(hash+i)%TYPES.length]:p.type;
  const elite=tier>=5 && (p.role==='glass'||p.role==='artillery'||p.role==='apex');
  const power=elite&&i>=14?200+((hash+i)%4)*15:Math.max(3,Math.round((9+i*1.45+tier*1.2)*statModifier*(special?1.22:1)));
  const accuracy=ACCURACIES[(speciesHash(species+'|'+i+'|accuracy')>>>3)%ACCURACIES.length];
  const name=special&&species==='Red Fury'?'Crimson Stormfire':species+' · '+(special?'✦ '+rotated:rotated);
  const maxPP=power>=150?5:power>=70?8:power>=35?12:power>=20?16:Math.max(5,20);
  return {name,power,accuracy,type,pp:maxPP,maxPP};
 });
}
// Spend exactly one PP per move use, normalizing legacy numeric-string saves safely.
export function spendMovePP(move){
 if(!move||typeof move!=='object')return false;
 const maxPP=Number(move.maxPP);
 const currentPP=Number(move.pp);
 const pp=Number.isFinite(currentPP)?Math.max(0,Math.floor(currentPP)):(Number.isFinite(maxPP)&&maxPP>0?Math.floor(maxPP):10);
 move.pp=pp;
 if(pp<=0)return false;
 move.pp=pp-1;
 return true;
}

export function signatureMove(d){
 const pool=speciesMoves(d);return pool[pool.length-1];
}
export function ensureMoves(d){
 const colossal=colossusMoves(d);if(colossal){d.moves=colossal.map(m=>({...m}));d.lostMoves=[];return;}
 const pool=speciesMoves(d);
 if(!Array.isArray(d.moves))d.moves=[];
 const valid=new Map([...pool,signatureMove(d)].map(m=>[m.name,m]));
 const existing=d.moves.map(m=>valid.get(m?.name)).filter(Boolean);
 // An older four-move loadout is converted to the new species identity automatically.
 if(existing.length!==4||new Set(existing.map(m=>m.name)).size!==4)
  d.moves=[...pool.slice(0,3),signatureMove(d)].map(m=>({...m}));
 else d.moves=existing.map(m=>{const old=d.moves.find(x=>x?.name===m.name),canonical=valid.get(m.name);return {...canonical,pp:Number.isFinite(old?.pp)?Math.max(0,Math.min(canonical.maxPP,old.pp)):canonical.maxPP,maxPP:canonical.maxPP};});
 if(!Array.isArray(d.lostMoves))d.lostMoves=[];
}
export function availableMoves(d){
 ensureMoves(d);
 const equipped=new Set(d.moves.map(m=>m.name));
 return speciesMoves(d).filter(m=>!equipped.has(m.name)&&!d.lostMoves.includes(m.name));
}
export function replaceMove(d,slot,name){
 ensureMoves(d);
 if(!(d.moveCredits>0)||d.level>100)return 'No move replacement available.';
 if(!Number.isInteger(slot)||slot<1||slot>4)return 'Select slot 1 through 4.';
 const move=availableMoves(d).find(m=>m.name.toLowerCase()===String(name).toLowerCase());
 if(!move)return 'That move is unavailable or permanently forgotten.';
 d.lostMoves.push(d.moves[slot-1].name);
 d.moves[slot-1]={...move};
 d.moveCredits--;
 return null;
}

export function promoteMoveLearn(dragon){
 if(dragon?.pendingMoveLearn||!Array.isArray(dragon?.pendingMoveQueue)||!dragon.pendingMoveQueue.length)return false;
 const next=dragon.pendingMoveQueue.shift();
 dragon.pendingMoveLearn={...next,token:String(dragon.id||dragon.species)+':'+next.unlockedAt+':'+Date.now()};
 if(!dragon.pendingMoveQueue.length)delete dragon.pendingMoveQueue;
 return true;
}


/**
 * Rebuild a dragon's species-specific loadout after evolution while preserving
 * the number and order of pending milestone move unlocks.
 */
export function refreshMovesAfterEvolution(dragon){
 const pending=[dragon?.pendingMoveLearn,...(dragon?.pendingMoveQueue||[])].filter(entry=>entry?.move);
 ensureMoves(dragon);
 dragon.lostMoves=[];
 const equipped=new Set(dragon.moves.map(move=>move.name));
 const candidates=speciesMoves(dragon).filter(move=>!equipped.has(move.name));
 const remapped=pending.slice(0,candidates.length).map((entry,index)=>({
  ...entry,
  move:{...candidates[index]},
  token:String(dragon.id||dragon.species)+':'+(entry.unlockedAt||0)+':'+Date.now()+':'+index
 }));
 if(remapped.length){
  dragon.pendingMoveLearn=remapped[0];
  if(remapped.length>1)dragon.pendingMoveQueue=remapped.slice(1);
  else delete dragon.pendingMoveQueue;
 }else{
  delete dragon.pendingMoveLearn;
  delete dragon.pendingMoveQueue;
 }
 return dragon.moves;
}
