import {colossusMoves,isColossusEntity} from './colossus-moves.js';
import {dragonProfile,speciesHash,TYPES} from './dragon-combat-profile.js';
import {describeMove,withDescription} from './move-descriptions.js';
import {MOVE_TYPES,ELEMENT_TYPES,TYPE_MOVE_LISTS,elementForSpecies,TYPE_ATTACK_NAMES,NORMAL_ATTACK_NAMES,NORMAL_STATUS_NAMES,STATUS_SUFFIXES,STATUS_EFFECTS} from './move-types.js';
import {mythicalMoves,topMythicalMoves,isMythicalSpecies,mythicalTypeConflict,rollMythicalMoves} from './mythicals.js';
export {describeMove};
export {MOVE_TYPES,ELEMENT_TYPES,TYPE_MOVE_LISTS,elementForSpecies};
export {TYPE_ATTACK_NAMES,NORMAL_ATTACK_NAMES,NORMAL_STATUS_NAMES,STATUS_SUFFIXES,STATUS_EFFECTS} from './move-types.js';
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
export const MOVE_POOL=MOVE_NAMES.map((name,i)=>withDescription({name,power:8+i*2,accuracy:90,type:accents[i%accents.length]}));
const ACCURACIES=[65,70,75,80,85,90,95,100];
const klass=d=>String(d?.dragonClass||d?.element||'').toLowerCase();
export function movesForClass(dragonClass){
 const key=String(dragonClass||'').toLowerCase();
 return (THEMES[key]||THEMES.mystery).slice(0,4).map((name,i)=>withDescription({name,power:18+i*7,accuracy:96-i*4,type:classTypes[key]||'shadow'}));
}
// Deterministic pseudo-random generator. Each species gets its own sequence so
// two dragons never share the same learn levels by accident.
function randomSource(seed){
 let state=(seed>>>0)||1;
 return ()=>{
  state=(state+0x6D2B79F5)>>>0;
  let t=state;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
function randomLevels(rng,count,min,max){
 const picked=new Set();
 let guard=0;
 while(picked.size<count&&guard++<5000)picked.add(min+Math.floor(rng()*(max-min+1)));
 for(let v=min;v<=max&&picked.size<count;v++)picked.add(v);
 return [...picked].sort((a,b)=>a-b);
}
const ATTACK_DESCRIPTION_PARTS=[
 p=>p.line,
 p=>'A swift '+p.label.toLowerCase()+' strike that rushes the foe.',
 p=>'Channels '+p.label.toLowerCase()+' energy into one heavy blow.',
 p=>'Unleashes a wild burst of '+p.label.toLowerCase()+' power.',
 p=>'A focused '+p.label.toLowerCase()+' technique with strong impact.',
 p=>'Slashes the target with concentrated '+p.label.toLowerCase()+' force.'
];
function attackDescription(element,name,hash){
 const meta=MOVE_TYPES[element]||MOVE_TYPES.normal;
 const part=ATTACK_DESCRIPTION_PARTS[(speciesHash(name+'|'+element+'|'+(hash%7))>>>1)%ATTACK_DESCRIPTION_PARTS.length];
 return part(meta);
}
function statusDescription(effect,hash){
 const variants={
  'buff:attack':'Raises the user attack for '+effect.turns+' turns.',
  'buff:defense':'Raises the user defense for '+effect.turns+' turns.',
  'buff:speed':'Boosts the user speed for '+effect.turns+' turns.',
  focus:'Sharpens focus and boosts the next attack for '+effect.turns+' turns.',
  guard:'Braces the user. The next hit taken is halved.',
  heal:'Restores '+(effect.percent||20)+'% of the user max HP.'
 };
 const key=effect.kind==='buff'?'buff:'+effect.stat:effect.kind;
 const base=variants[key]||'Changes the flow of battle in the user favor.';
 const prefixes=['Status move. ','Support move. ','State move. ','Technique. '];
 return prefixes[hash%prefixes.length]+base;
}
function statusMove(baseName,element,effect,hash){
 return {
  name:baseName,element,type:MOVE_TYPES[element]?.combat||'normal',power:0,accuracy:0,status:true,effect,
  pp:12,maxPP:12,description:statusDescription(effect,hash)
 };
}
// Every dragon gets sixteen techniques: eight Normal moves shared by all dragons
// and eight moves of its ONE class-based elemental type. Status moves have
// 0 power and 0 accuracy. Attack power grows with the dragon level.
export function speciesMoves(d){
 const colossal=colossusMoves(d);if(colossal)return colossal.map(m=>withDescription({...m}));
 const mythical=mythicalMoves(d);if(mythical)return mythical;
 if(String(d?.species||'').trim()==='Alpha Dragon'){
  const elementByCombat={storm:'electric',shadow:'shadow',stone:'earth',ember:'fire',bloom:'nature',metal:'light',tide:'water',venom:'venom',frost:'ice'};
  return ALPHA_DRAGON_MOVES.map(m=>withDescription({...m,element:elementByCombat[m.type]||'dragon'}));
 }
 const species=String(d?.species||'Dragon'),cls=klass(d),p=dragonProfile(species,cls),hash=speciesHash(species);
 const statModifier={colossus:0.78,bastion:0.8,glass:1.28,sprinter:1.08,artillery:1.34,trickster:0.92,balanced:1,apex:1.35}[p.role]||1;
 const tier=Math.max(1,Math.min(5,Number(d?.powerTier)||1));
 const level=Math.max(1,Math.min(100,Math.floor(Number(d?.level)||1)));
 const levelScale=0.18+0.82*(level/100);
 const element=elementForSpecies(species,cls),meta=MOVE_TYPES[element]||MOVE_TYPES.normal;
 const attacks=TYPE_ATTACK_NAMES[element]||TYPE_ATTACK_NAMES.fire;
 const attackRotation=hash%attacks.length;
 const elementalAttacks=Array.from({length:6},(_,i)=>({base:attacks[(attackRotation+i)%attacks.length],element,attack:true}));
 const nRot=hash%NORMAL_ATTACK_NAMES.length;
 const normalAttacks=Array.from({length:4},(_,i)=>({base:NORMAL_ATTACK_NAMES[(nRot+i*3)%NORMAL_ATTACK_NAMES.length],element:'normal',attack:true}));
 const sRot=hash%STATUS_SUFFIXES.length;
 const elementalStatuses=Array.from({length:2},(_,i)=>statusMove(meta.label+' '+STATUS_SUFFIXES[(sRot+i*3)%STATUS_SUFFIXES.length],element,{...STATUS_EFFECTS[(hash+i*2+1)%STATUS_EFFECTS.length]},hash+i));
 const nsRot=hash%NORMAL_STATUS_NAMES.length;
 const normalStatuses=Array.from({length:4},(_,i)=>statusMove(NORMAL_STATUS_NAMES[(nsRot+i*2)%NORMAL_STATUS_NAMES.length],'normal',{...STATUS_EFFECTS[(hash+i+3)%STATUS_EFFECTS.length]},hash+i+11));
 // Slot layout: index 15 is always the elemental signature attack; 0-2 are the
 // starting moves; the rest mix Normal and elemental techniques.
 const slots=new Array(16).fill(null);
 const elementalAttackSlots=[0,2,4,8,12,15],elementalStatusSlots=[6,10];
 const normalAttackSlots=[1,3,5,7],normalStatusSlots=[9,11,13,14];
 elementalAttackSlots.forEach((slot,i)=>{slots[slot]=elementalAttacks[i];});
 elementalStatusSlots.forEach((slot,i)=>{slots[slot]=elementalStatuses[i];});
 normalAttackSlots.forEach((slot,i)=>{slots[slot]=normalAttacks[i];});
 normalStatusSlots.forEach((slot,i)=>{slots[slot]=normalStatuses[i];});
 const elite=tier>=5&&(p.role==='glass'||p.role==='artillery'||p.role==='apex');
 const moves=slots.map((entry,i)=>{
  if(!entry.attack){
   return withDescription({...entry,name:species+' · '+entry.name});
  }
  const special=i===15;
  const basePower=(24+i*8+tier*7)*statModifier*levelScale*(special?1.22:1);
  const power=elite&&i>=14?Math.max(200,Math.round((230+(hash%4)*12+i-14)*levelScale)):Math.max(8,Math.round(basePower));
  const accuracy=ACCURACIES[(speciesHash(species+'|'+entry.base+'|accuracy')>>>3)%ACCURACIES.length];
  const maxPP=Math.max(5,power>=220?5:power>=150?6:power>=90?8:power>=50?10:power>=25?12:16);
  const name=species+' · '+entry.base;
  const type=entry.element==='normal'?'normal':meta.combat;
  return withDescription({name,element:entry.element,type,power,accuracy,pp:maxPP,maxPP,description:attackDescription(entry.element,name,hash+i)});
 });
 if(species.trim().toLowerCase()==='red fury'){
  moves[15]=withDescription({name:'Crimson Stormfire',element:'fire',type:'ember',power:Math.max(250,Math.round(260*levelScale)),accuracy:100,pp:5,maxPP:5,description:'Red Fury unleashes its legendary crimson stormfire.'});
 }
 if(species.trim().toLowerCase()==='night fury'){
  moves[11]=withDescription({name:'Plasma Blast',element:'electric',type:'storm',power:250,accuracy:100,pp:5,maxPP:5,description:'Fires a charged blast of violet lightning.'});
 }
 return moves;
}
// Moves unlock at random levels between 6 and 100. The levels are fixed per
// species, so the learnset screen always shows the same truth for a dragon.
// Give a fresh Mythical a random four-move loadout with four unique move types.
export function equipRandomMythicalMoves(dragon,rng){
 if(!isMythicalSpecies(dragon?.species))return false;
 const rolled=rollMythicalMoves(dragon,rng);
 if(rolled.length===4){dragon.moves=rolled;dragon.lostMoves=[];return true;}
 return false;
}
// Give a fresh Mythical its four strongest moves with four different types.
export function equipTopMythicalMoves(dragon){
 if(!isMythicalSpecies(dragon?.species))return false;
 const moves=topMythicalMoves(dragon);
 if(moves.length===4){dragon.moves=moves;dragon.lostMoves=[];return true;}
 return false;
}
export function moveLearnSchedule(d){
 const pool=speciesMoves(d),learnable=pool.slice(3,15);
 const species=String(d?.species||'Dragon');
 const hash=speciesHash(species+'|learnset-v3');
 const rng=randomSource(hash);
 const levels=randomLevels(rng,learnable.length,6,100);
 const entries=learnable.map((move,index)=>({name:move.name,level:levels[index],move:{...move}}));
 // Shuffle which move gets which level so the order is random too.
 for(let i=entries.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[entries[i],entries[j]]=[entries[j],entries[i]];}
 // Signature lesson exception: Night Fury Plasma Blast is always learned at 60.
 const plasma=entries.find(entry=>entry.name==='Plasma Blast');
 if(plasma&&plasma.level!==60){
  const other=entries.find(entry=>entry!==plasma&&entry.level===60);
  if(other){other.level=plasma.level;plasma.level=60;}
  else plasma.level=60;
 }
 return entries.sort((a,b)=>a.level-b.level);
}
// Apply a 0-power status move effect. Returns a short line for battle narration.
export function applyMoveEffect(p,d,move){
 const effect=move?.effect;
 if(!p||!d||!effect)return null;
 if(effect.kind==='buff'){
  const field=effect.stat==='attack'?'attackBoostTurns':effect.stat==='defense'?'defenseBoostTurns':effect.stat==='speed'?'speedBoostTurns':null;
  if(!field)return null;
  const turns=Math.max(1,Number(effect.turns)||3);
  p[field]=Math.max(Number(p[field])||0,turns);
  return 'Your '+effect.stat+' rose for '+turns+' turns.';
 }
 if(effect.kind==='focus'){
  const turns=Math.max(1,Number(effect.turns)||3);
  p.focusBoostTurns=Math.max(Number(p.focusBoostTurns)||0,turns);
  return 'Focus sharpened. The next attacks hit harder.';
 }
 if(effect.kind==='guard'){p.guardNextHit=true;return 'Guard raised. The next hit is halved.';}
 if(effect.kind==='heal'){
  const maxHp=Math.max(1,Number(d.maxHp)||1),before=Math.max(0,Number(d.hp)||0);
  const healed=Math.max(1,Math.round(maxHp*Math.max(1,Math.min(50,Number(effect.percent)||20))/100));
  d.hp=Math.min(maxHp,before+healed);
  return 'Restored '+(d.hp-before)+' HP.';
 }
 return null;
}
export function movesAtLevel(d,level){
 return moveLearnSchedule(d).filter(entry=>entry.level===Number(level));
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
export function moveSlotLimit(d){
 return isColossusEntity(d)?6:4;
}
export function ensureMoves(d){
 if(d?.guildDragon){
  const moves=Array.isArray(d.moves)?d.moves.slice(0,4):[];
  d.moves=moves.map(move=>({...move,pp:Number.isFinite(Number(move.pp))?Math.max(0,Math.min(Number(move.maxPP)||move.pp,Number(move.pp))):Number(move.maxPP)||10,maxPP:Number(move.maxPP)||10}));
  d.level=100;d.xp=0;d.totalXp=0;d.lostMoves=[];return;
 }
 const colossal=colossusMoves(d);if(colossal){d.moves=colossal.map(m=>({...m}));d.lostMoves=[];return;}
 if(isMythicalSpecies(d?.species)){
  const pool=speciesMoves(d),valid=new Map(pool.map(m=>[m.name,m]));
  if(!Array.isArray(d.moves))d.moves=[];
  const existing=d.moves.map(m=>valid.get(m?.name)).filter(Boolean);
  const validLoadout=existing.length===4&&new Set(existing.map(m=>m.name)).size===4&&new Set(existing.map(m=>m.element)).size===4;
  if(!validLoadout)d.moves=[pool[0],pool[1],pool[2],pool[15]].map(m=>({...m}));
  else d.moves=existing.map(m=>{const old=d.moves.find(x=>x?.name===m.name);return {...m,pp:Number.isFinite(old?.pp)?Math.max(0,Math.min(m.maxPP,old.pp)):m.maxPP,maxPP:m.maxPP};});
  if(!Array.isArray(d.lostMoves))d.lostMoves=[];
  return;
 }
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
 if(mythicalTypeConflict(d,move,slot-1))return 'Mythical dragons cannot equip two moves of the same type.';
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
// Teach a pending milestone move by numbered slot (1-4) or by the exact old move name.
export function teachPendingMove(dragon,choice){
 if(!dragon?.pendingMoveLearn)return {error:'No dragon is waiting to learn a move.'};
 ensureMoves(dragon);
 const pending=dragon.pendingMoveLearn;
 if(!Array.isArray(dragon.moves)||dragon.moves.length!==4)return {error:'Move loadout is invalid. Your dragon must have exactly four equipped moves.'};
 const text=String(choice??'').trim();
 let slot=-1;
 if(/^[1-4]$/.test(text))slot=Number(text)-1;
 else slot=dragon.moves.findIndex(move=>String(move.name).toLowerCase()===text.replace(/^--/,'').toLowerCase());
 if(slot<0)return {error:'Choose a slot 1-4 or the exact name of a move to replace. Current moves: '+dragon.moves.map((move,index)=>(index+1)+'. '+move.name).join(', ')};
 if(mythicalTypeConflict(dragon,pending.move,slot))return {error:'Mythical dragons cannot equip two moves of the same type.'};
 const old=dragon.moves[slot];
 dragon.lostMoves||=[];
 if(!dragon.lostMoves.includes(old.name))dragon.lostMoves.push(old.name);
 dragon.moves[slot]={...pending.move};
 delete dragon.pendingMoveLearn;
 promoteMoveLearn(dragon);
 return {dragon:dragon.species,learned:pending.move.name,description:pending.move.description,replaced:old.name,slot:slot+1,nextPending:Boolean(dragon.pendingMoveLearn)};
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
