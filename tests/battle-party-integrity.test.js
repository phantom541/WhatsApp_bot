import test from 'node:test';
import assert from 'node:assert/strict';
import {activeDragon,setBattleLead,promotePartyMemberToLead,hasHealthyPartyMember,ensureCollection,partyDragon,resumeDungeonWithPartyMember} from '../lib/collection.js';
import {enemyTurn,useMove} from '../lib/combat.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {createColossus} from '../lib/colossi.js';
import {colossusMoves,isColossusEntity} from '../lib/colossus-moves.js';
import {ensureMoves} from '../lib/moves.js';

const dragon=(id,species='Timberjack',hp=120)=>({id,species,hp,maxHp:120,attack:35,defense:5,speed:20,level:20,moves:[]});

test('party slot one always becomes the lead when a new battle starts',()=>{
 const lead=dragon('timberjack','Timberjack'),reserves=[dragon('r2','Night Fury'),dragon('r3','Gronckle'),dragon('r4','Skrill'),dragon('r5','Razorwhip')],beast=createColossus(0);
 const roster=[lead,...reserves,beast],p={dragons:roster,party:roster.map(d=>d.id),activeDragonId:beast.id};
 assert.equal(setBattleLead(p),lead);
 assert.equal(activeDragon(p),lead);
 assert.equal(p.activeDragonId,lead.id);
});

test('a healthy dungeon-lobby selection is promoted into party position one',()=>{
 const fainted=dragon('fainted','Timberjack',0),reserve=createColossus(2),third=dragon('third','Night Fury');
 const p={dragons:[fainted,reserve,third],party:[fainted.id,reserve.id,third.id],activeDragonId:fainted.id,activeDungeon:'rose',dungeonFloor:4};
 const lead=promotePartyMemberToLead(p,2);
 assert.equal(lead,reserve);
 assert.deepEqual(p.party,[reserve.id,fainted.id,third.id]);
 assert.equal(partyDragon(p,1),reserve);
 assert.equal(setBattleLead(p),reserve);
 assert.equal(activeDragon(p),reserve);
});

test('a fainted member cannot be promoted into the dungeon lead slot',()=>{
 const fainted=dragon('fainted','Timberjack',0),reserve=createColossus(2);
 const p={dragons:[fainted,reserve],party:[fainted.id,reserve.id],activeDungeon:'rose'};
 assert.equal(promotePartyMemberToLead(p,1),null);
 assert.deepEqual(p.party,[fainted.id,reserve.id]);
 assert.equal(promotePartyMemberToLead(p,3),null);
});

test('a fainted active member is not silently replaced by another party slot',()=>{
 const lead=dragon('lead','Timberjack',0),reserve=createColossus(0);
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id],activeDragonId:lead.id,activeEncounter:{id:'wild'}};
 assert.equal(activeDragon(p),null);
 assert.equal(hasHealthyPartyMember(p),true);
});

test('enemy turns persist actual HP loss and require an explicit replacement',()=>{
 const lead=dragon('lead','Timberjack',1),reserve=createColossus(0);
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id],activeDragonId:lead.id,activeEncounter:{id:'wild'}};
 let result;
 // Enemy attacks can legitimately miss. Repeat until a high-power hit lands so
 // this integrity test verifies lethal damage rather than depending on RNG.
 for(let attempt=0;attempt<25&&lead.hp>0;attempt++)result=enemyTurn(p,{species:'Training Brute',level:100, hp:1000,maxHp:1000,attack:1000,defense:0,speed:1000});
 assert.equal(lead.hp,0);
 assert.equal(result.dragonHp,0);
 assert.equal(result.needsSwitch,true);
 assert.equal(result.lost,undefined);
 assert.equal(activeDragon(p),null);
});

test('legacy Colossus records without colossusId still receive six canonical moves',()=>{
 const beast=createColossus(0);
 const legacy={...beast,colossusId:undefined,isColossus:undefined,rarity:'Colossus'};
 assert.equal(isColossusEntity(legacy),true);
 assert.equal(colossusMoves(legacy).length,6);
 ensureMoves(legacy);
 assert.equal(legacy.moves.length,6);
 const p={dragons:[legacy],party:[legacy.id],activeDragonId:legacy.id,activeEncounter:{species:'Training Target',level:1,hp:99999,maxHp:99999,attack:1,defense:1,speed:1}};
 const result=useMove(p,6);
 assert.equal(result.error,undefined);
 assert.equal(result.move,colossusMoves(legacy)[5].name);
});

test('legacy Colossus records with a generic species label still resolve six moves',()=>{
 const beast=createColossus(1);
 const legacy={...beast,colossusId:undefined,species:'Colossus',name:beast.species,isColossus:true,moves:[]};
 assert.equal(isColossusEntity(legacy),true);
 ensureMoves(legacy);
 assert.equal(legacy.moves.length,6);
 const p={dragons:[legacy],party:[legacy.id],activeDragonId:legacy.id,activeEncounter:{species:'Training Target',level:1,hp:999999,maxHp:999999,attack:1,defense:1,speed:1}};
 for(const slot of [5,6]){
  const result=useMove(p,slot);
  assert.equal(result.error,undefined,'legacy Colossus slot '+slot);
  assert.equal(result.move,colossusMoves(legacy)[slot-1].name);
 }
});

test('all seven Colossi can use move slots five and six in wild and dungeon battles',()=>{
 for(let index=0;index<7;index++){
  const beast=createColossus(index);
  beast.hp=1_000_000;beast.maxHp=1_000_000;beast.speed=100_000;
  const p={dragons:[beast],party:[beast.id],activeDragonId:beast.id,activeEncounter:{species:'Training Target',level:1,hp:10_000_000,maxHp:10_000_000,attack:1,defense:0,speed:1}};
  const expected=colossusMoves(beast);
  for(const slot of [5,6]){
   const result=useMove(p,slot);
   assert.equal(result.error,undefined,beast.species+' wild slot '+slot);
   assert.equal(result.move,expected[slot-1].name);
  }
  const dungeonBeast=createColossus(index);
  dungeonBeast.hp=1_000_000;dungeonBeast.maxHp=1_000_000;
  const dungeonPlayer={dragons:[dungeonBeast],party:[dungeonBeast.id],activeDragonId:dungeonBeast.id,activeDungeon:'green',dungeonBattle:{enemy:{species:'Training Dungeon Mob',level:1,hp:10_000_000,maxHp:10_000_000,attack:1,defense:0,speed:1,dungeonKey:'green'}}};
  const dungeonMoves=colossusMoves(dungeonBeast);
  for(const slot of [5,6]){
   const result=dungeonFight(dungeonPlayer,slot);
   assert.equal(result.error,undefined,dungeonBeast.species+' dungeon slot '+slot);
   assert.equal(result.move,dungeonMoves[slot-1].name);
  }
 }
});

test('legacy party object references are normalized and slot three resolves its Colossus',()=>{
 const first=dragon('first','Timberjack'),second=dragon('second','Night Fury'),wethermon=createColossus(1);
 const p={dragons:[first,second,wethermon],party:[{id:first.id},{id:second.id},{id:wethermon.id}]};
 ensureCollection(p);
 assert.deepEqual(p.party,[first.id,second.id,wethermon.id]);
 assert.equal(partyDragon(p,3),wethermon);
 p.activeDragonId=wethermon.id;
 assert.equal(activeDragon(p),wethermon);
 assert.equal(hasHealthyPartyMember(p),true);
});


test('dungeon faint -> swap selects the exact healthy replacement and resumes with it',()=>{
 const fainted=dragon('razorwhip','Razorwhip',1);
 const replacement=dragon('replacement','Night Fury',1_000_000);
 replacement.maxHp=1_000_000;
 const p={
  dragons:[fainted,replacement],
  party:[fainted.id,replacement.id],
  activeDragonId:fainted.id,
  activeDungeon:'green',
  dungeonFloor:3,
  dungeonBattle:{enemy:{species:'Test Dungeon Enemy',level:20,hp:1_000_000_000_000_000,maxHp:1_000_000_000_000_000,attack:1,defense:1,speed:1,dungeonKey:'green'}}
 };
 let faintResult;
 for(let attempt=0;attempt<30;attempt++){
  faintResult=dungeonFight(p,1);
  if(faintResult.needsSwitch)break;
 }
 assert.equal(faintResult.needsSwitch,true);
 assert.equal(fainted.hp,0);
 assert.equal(p.pendingBattleSwitch.dragonId,fainted.id);
 assert.equal(activeDragon(p),null);

 const switched=resumeDungeonWithPartyMember(p,2);
 assert.equal(switched.error,undefined);
 assert.equal(switched.dragon.id,replacement.id);
 assert.equal(p.activeDragonId,replacement.id);
 assert.equal(p.pendingBattleSwitch,undefined);

 const attackResult=dungeonFight(p,1);
 assert.equal(attackResult.error,undefined);
 assert.equal(attackResult.needsSwitch,undefined);
 assert.equal(attackResult.dragonSpecies,replacement.species);
 assert.equal(replacement.hp>0,true);
 assert.equal(fainted.hp,0);
 assert.ok(p.dungeonBattle,'The same dungeon encounter must remain active');
});

test('dungeon replacement rejects a fainted slot without changing the active fighter',()=>{
 const fainted=dragon('fainted','Razorwhip',0);
 const reserve=createColossus(3);
 const p={dragons:[fainted,reserve],party:[fainted.id,reserve.id],activeDragonId:fainted.id,dungeonBattle:{enemy:{species:'Test',hp:1000,maxHp:1000,level:1,attack:1,defense:1,speed:1,dungeonKey:'green'}},pendingBattleSwitch:{dungeon:true,dragonId:fainted.id}};
 const result=resumeDungeonWithPartyMember(p,1);
 assert.match(result.error,/no healthy/i);
 assert.equal(p.activeDragonId,fainted.id);
 assert.ok(p.pendingBattleSwitch);
});


test('a recovered active dragon with stale pending-switch ID is not falsely fainted',()=>{
 const recovered=dragon('recovered','Whispercrest',47);
 const p={
  dragons:[recovered],party:[recovered.id],activeDragonId:recovered.id,
  activeDungeon:'green',dungeonFloor:3,
  pendingBattleSwitch:{dungeon:true,dragonId:recovered.id,createdAt:Date.now()},
  dungeonBattle:{enemy:{species:'Recovery Test Dummy',level:1,hp:1_000_000,maxHp:1_000_000,attack:1,defense:1,speed:1,dungeonKey:'green'}}
 };
 const result=dungeonFight(p,1);
 assert.equal(result.error,undefined);
 assert.equal(result.dragonFainted,undefined);
 assert.equal(result.needsSwitch,undefined);
 assert.ok(result.dragonHp>0,'the healthy dragon must remain alive after the enemy turn');
 assert.equal(p.pendingBattleSwitch,undefined);
});
