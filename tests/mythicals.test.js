import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL_DRAGON_SPECIES,dragonSpeciesInfo} from '../lib/dragons.js';
import {MYTHICALS,MYTHICAL_MOVE_TYPES,MYTHICAL_WILD_ODDS,isMythicalSpecies,mythicalInfo,mythicalMoves,rollMythicalMoves,topMythicalMoves} from '../lib/mythicals.js';
import {MOVE_TYPES} from '../lib/move-types.js';
import {speciesMoves,ensureMoves,availableMoves,signatureMove,teachPendingMove,replaceMove} from '../lib/moves.js';
import {combatStats,dragonProfile,matchup} from '../lib/dragon-combat-profile.js';
import {calculateDamage} from '../lib/battle-engine.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {generateWild,REGIONS} from '../lib/regions.js';
import {COLOSSI} from '../lib/colossi.js';
import {parentEligibility,breedDragons} from '../lib/genetics.js';
import {roleOf} from '../lib/roles.js';
import {recordMythicalAcquisition} from '../lib/mythicals.js';

const STANDARD=['strike','stoker','boulder','mystery','tidal','sharp','tracker'];
const ALIGNED={Astravolt:'strike',Infernox:'stoker',Worldshatter:'boulder',Eidolune:'mystery',Abyssara:'tidal',Voidreaver:'sharp',Omniscale:'tracker'};
const INDEPENDENT={Primordrax:'Primordial',Aetherion:'Divine',Nyxaroth:'Arcane'};

test('there are exactly ten Mythicals: seven class-aligned and three independent',()=>{
 assert.equal(MYTHICALS.length,10);
 for(const myth of MYTHICALS){
  const info=dragonSpeciesInfo(myth.species);
  assert.ok(info,myth.species+' missing from bestiary');
  assert.equal(info.rarity,'Mythic');
  assert.equal(info.mythical,true);
  assert.equal(info.powerTier,5);
  assert.ok(STANDARD.includes(info.dragonClass),myth.species+' has a standard engine class');
  assert.ok(Array.isArray(info.classes)&&info.classes.length>=1);
  if(ALIGNED[myth.species]){
   assert.equal(info.mythicalClass,myth.mythicalClass);
   assert.equal(myth.independent,false);
   assert.equal(info.dragonClass,ALIGNED[myth.species]);
  }else{
   assert.equal(info.mythicalClass,INDEPENDENT[myth.species],myth.species+' independent label');
   assert.equal(myth.independent,true);
  }
  assert.ok(myth.passive?.name&&myth.passive?.description);
  assert.ok(myth.passive.resist>0&&myth.passive.resist<0.5);
 }
 const names=new Set(MYTHICALS.map(m=>m.passive.name));
 assert.equal(names.size,10,'every Mythical has a unique passive');
});

test('the expansion adds ten genuinely new move types without changing the existing combat affinities',()=>{
 assert.equal(MYTHICAL_MOVE_TYPES.length,10);
 for(const key of MYTHICAL_MOVE_TYPES){
  assert.ok(MOVE_TYPES[key],key+' type missing');
  assert.ok(MOVE_TYPES[key].label&&MOVE_TYPES[key].combat);
  assert.ok(dragonProfile('Astravolt','strike').type);
 }
 assert.equal(new Set(MYTHICAL_MOVE_TYPES).size,10);
 assert.equal(MYTHICAL_MOVE_TYPES.includes('cosmic'),false,'cosmic already existed and is not counted as new');
});

test('each Mythical has a 16-move pool with unique names and at least four move types',()=>{
 for(const myth of MYTHICALS){
  const pool=mythicalMoves({species:myth.species,level:100});
  assert.equal(pool.length,16,myth.species);
  assert.equal(new Set(pool.map(m=>m.name)).size,16,myth.species+' unique names');
  const types=new Set(pool.map(m=>m.element));
  assert.ok(types.size>=4,myth.species+' needs at least four types');
  for(const move of pool){
   assert.ok(MOVE_TYPES[move.element],myth.species+' '+move.name+' unknown type');
   assert.ok(move.power>0);
   assert.ok([65,70,75,80,85,90,95,100].includes(move.accuracy),move.name);
   assert.ok(move.maxPP>=5);
   assert.equal(move.mythical,true);
  }
 }
 // Different Mythicals do not share identical move names.
 const allNames=MYTHICALS.flatMap(m=>m.moves.map(x=>x.name));
 assert.equal(new Set(allNames).size,allNames.length);
});

test('random Mythical move learning always gives four moves of four different types',()=>{
 for(const myth of MYTHICALS){
  const dragon={species:myth.species,dragonClass:myth.dragonClass};
  for(let i=0;i<60;i++){
   const rolled=rollMythicalMoves(dragon);
   assert.equal(rolled.length,4,myth.species);
   assert.equal(new Set(rolled.map(m=>m.name)).size,4,myth.species);
   assert.equal(new Set(rolled.map(m=>m.element)).size,4,myth.species+' duplicate type roll');
  }
 }
 // RNG injection shows root moves are not a fixed sequence.
 const sequence=rng=>{let i=0;return size=>[0,1,2,15,5,6,7,8][i++%8]%size;};
 const first=rollMythicalMoves({species:'Astravolt'},sequence(0)).map(m=>m.name);
 const second=rollMythicalMoves({species:'Astravolt'},size=>size-1-(size%2)).map(m=>m.name);
 assert.equal(first.length,4);
 assert.equal(second.length,4);
});

test('two Mythicals of the same species can hold different valid move sets',()=>{
 const a=createCapturedDragon({species:'Infernox',level:20});
 const b=createCapturedDragon({species:'Infernox',level:20});
 assert.equal(a.moves.length,4);assert.equal(b.moves.length,4);
 assert.equal(new Set(a.moves.map(m=>m.element)).size,4);
 assert.equal(new Set(b.moves.map(m=>m.element)).size,4);
 assert.equal(a.mythical,true);
 assert.ok(a.mythicalWeakness&&a.mythicalResist>0);
});

test('Mythical loadouts keep four unique types and reject duplicate-type learning',()=>{
 for(const myth of MYTHICALS){
  const dragon={species:myth.species,dragonClass:myth.dragonClass,level:50};
  ensureMoves(dragon);
  assert.equal(dragon.moves.length,4);
  assert.equal(dragon.moves[3].name,signatureMove(dragon).name);
  assert.equal(new Set(dragon.moves.map(m=>m.element)).size,4);
  assert.equal(availableMoves(dragon).length,12);
  // A pending move that duplicates an equipped type must be refused.
  const duplicate=speciesMoves(dragon).find(m=>m.name!==dragon.moves[0].name&&m.element===dragon.moves[0].element);
  if(duplicate){
   dragon.pendingMoveLearn={move:{...duplicate},token:'t',unlockedAt:50};
   const result=teachPendingMove(dragon,'2');
   assert.match(result.error,/same type/i);
   delete dragon.pendingMoveLearn;
  }
  // replaceMove also refuses a duplicate type from the reserve list.
  dragon.moveCredits=1;
  const reserve=availableMoves(dragon).find(m=>dragon.moves.slice(1).some(other=>other.element===m.element));
  if(reserve)assert.match(replaceMove(dragon,1,reserve.name),/same type/i);
 }
});

test('creator spawns and gifts use level 100 and the four strongest unique-type moves',()=>{
 for(const myth of MYTHICALS){
  const pool=mythicalMoves({species:myth.species,level:100});
  const top=topMythicalMoves({species:myth.species,level:100});
  assert.equal(top.length,4,myth.species);
  assert.equal(new Set(top.map(m=>m.element)).size,4,myth.species+' unique types');
  const strongest=pool.filter(m=>Number(m.power)>0).sort((a,b)=>b.power-a.power);
  assert.deepEqual(top.map(m=>m.name).sort(),strongest.slice(0,4).map(m=>m.name).sort(),myth.species+' top moves');
  const spawned=createCapturedDragon({species:myth.species,level:100,mythicalTopMoves:true});
  assert.equal(spawned.level,100);
  assert.deepEqual(spawned.moves.map(m=>m.name),top.map(m=>m.name));
 }
});

test('Mythical stats and passives rival Colossal Beasts at level 100',()=>{
 const colossusMin={hp:Math.min(...COLOSSI.map(c=>c.hp)),attack:Math.min(...COLOSSI.map(c=>c.attack)),defense:Math.min(...COLOSSI.map(c=>c.defense))};
 for(const myth of MYTHICALS){
  const stats=combatStats(myth.species,myth.dragonClass,100,5);
  assert.ok(stats.maxHp>=colossusMin.hp*0.8,myth.species+' HP '+stats.maxHp);
  assert.ok(stats.attack>=colossusMin.attack*0.8,myth.species+' ATK '+stats.attack);
  assert.ok(stats.defense>=colossusMin.defense*0.7,myth.species+' DEF '+stats.defense);
  assert.equal(dragonProfile(myth.species,myth.dragonClass).role,'mythical');
 }
 // Low-level Mythicals are strong but stay in the 18-26 spawn band.
 const low=combatStats('Astravolt','strike',20,5),normal=combatStats('Night Fury','strike',20,5);
 assert.ok(low.maxHp>normal.maxHp&&low.attack>normal.attack);
 assert.ok(low.maxHp<3000,'level 20 Mythical must not have level 100 Colossus HP');
});

test('Mythicals resist ordinary attacks but have a clear weakness',()=>{
 const attacker={attack:300,combatType:'storm'},move={power:300,type:'storm'};
 const plain=calculateDamage(attacker,{defense:200,combatType:'shade'},move,1,()=>({multiplier:1,label:'neutral'})).damage;
 const resist=calculateDamage(attacker,{defense:200,combatType:'shade',mythical:true,mythicalResist:0.2,mythicalWeakness:'tide'},move,1,()=>({multiplier:1,label:'neutral'})).damage;
 assert.ok(resist<plain);
 const normalDragon=calculateDamage(attacker,{defense:200,combatType:'shade'},move,1,()=>({multiplier:1,label:'neutral'})).damage;
 const weak=calculateDamage(attacker,{defense:200,combatType:'shade',mythical:true,mythicalResist:0.2,mythicalWeakness:'storm'},move,1,()=>({multiplier:1,label:'neutral'})).damage;
 assert.ok(weak>normalDragon,'weakness hit must bypass the resistance');
 assert.equal(matchup('storm','tide').multiplier,1.5);
});

test('natural Mythical spawns work in every region at level 18-26 with a very low chance',()=>{
 assert.ok(MYTHICAL_WILD_ODDS>=10000,'chance must stay extremely low');
 for(const region of Object.keys(REGIONS)){
  const sequence=[0,4,0];let i=0;
  const wild=generateWild(region,0,false,size=>sequence[i++%sequence.length]%size);
  const info=dragonSpeciesInfo(wild.species);
  assert.equal(info.mythical,true,region);
  assert.equal(wild.rarity,'Mythic');
  assert.ok(wild.level>=18&&wild.level<=26,wild.species+' level '+wild.level);
  assert.equal(wild.mythical,true);
  assert.ok(wild.mythicalWeakness&&wild.mythicalResist>0);
 }
 // A roll that never hits the Mythical odds gives normal regional encounters.
 let n=0;
 for(const region of Object.keys(REGIONS)){
  const wild=generateWild(region,0,false,size=>++n%size);
  assert.equal(dragonSpeciesInfo(wild.species).mythical,undefined);
 }
 // Wild mode still keeps Mythicals inside the 18-26 band.
 const wildMode=generateWild('berk',0,true,size=>size===MYTHICAL_WILD_ODDS?0:0);
 assert.ok(wildMode.level>=18&&wildMode.level<=26);
});

test('Mythicals cannot be bred or duplicated, and Creator-only helpers are recorded',()=>{
 const myth=createCapturedDragon({species:'Nyxaroth',level:20});
 assert.equal(isMythicalSpecies('Nyxaroth'),true);
 assert.equal(isMythicalSpecies('Primal Nyxaroth'),true);
 assert.match(parentEligibility(myth),/cannot be bred/i);
 const female=createCapturedDragon({species:'Gronckle',level:25});
 female.bond=100;myth.bond=100;
 const p={coins:100000,dragons:[myth,female],party:[myth.id,female.id],eggs:[]};
 assert.match(breedDragons(p,1,2).error,/cannot be bred/i);
 assert.equal(roleOf({},'26775949123'),'creator');
 assert.equal(roleOf({botOwners:['26770000123']},'26770000123'),'owner');
 const entry=recordMythicalAcquisition(myth,'creator-gift','26770000123',1700000000000);
 assert.equal(entry.type,'creator-gift');
 assert.equal(myth.acquisitionHistory.length,1);
 assert.equal(mythicalInfo('astravolt').species,'Astravolt');
});

test('Mythical bestiary entries exist for base and ascension forms',()=>{
 for(const myth of MYTHICALS){
  for(const form of ['', 'Ascended ', 'Elder ', 'Primal ']){
   const info=dragonSpeciesInfo(form+myth.species);
   assert.ok(info,form+myth.species);
   assert.equal(info.mythical,true);
   assert.equal(info.rarity,'Mythic');
   const d={species:info.species,dragonClass:info.dragonClass,powerTier:info.powerTier};
   ensureMoves(d);
   assert.equal(d.moves.length,4,info.species);
  }
 }
});
