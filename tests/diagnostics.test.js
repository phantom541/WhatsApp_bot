import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectDatabase} from '../lib/diagnostics.js';

const dragon=(id='d1')=>({
 id,species:'Night Fury',level:10,hp:80,maxHp:100,attack:20,defense:12,speed:18,
 moves:[1,2,3,4].map(index=>({name:'Move '+index,pp:10,maxPP:10}))
});

test('diagnostics accept a structurally sound player and creature record',()=>{
 const report=inspectDatabase({players:{player1:{
  dragons:[dragon()],party:['d1'],den:[],coins:100,bank:200,inventory:['potion']
 }}});
 assert.equal(report.players,1);
 assert.equal(report.dragons,1);
 assert.deepEqual(report.issues,[]);
});

test('diagnostics report duplicate ownership, invalid stats, inventory and balances',()=>{
 const broken=dragon('duplicate');
 broken.hp=120;
 broken.attack=NaN;
 broken.moves[0].pp=11;
 const report=inspectDatabase({players:{player1:{
  dragons:[broken,dragon('duplicate')],party:['duplicate','missing','duplicate'],
  den:['duplicate'],coins:-5,bank:Number.MAX_SAFE_INTEGER+1,inventory:[null,{id:'potion',quantity:0}],
  activeDungeon:'unknown',dungeonBattle:{enemy:{hp:120,maxHp:100}}
 }}});
 const messages=report.issues.map(issue=>issue.message).join('\n');
 assert.match(messages,/Duplicate creature ID/);
 assert.match(messages,/HP is invalid/);
 assert.match(messages,/invalid attack stat/);
 assert.match(messages,/malformed move or PP/);
 assert.match(messages,/unknown creature reference/);
 assert.match(messages,/duplicate creature reference/);
 assert.match(messages,/both party and den/);
 assert.match(messages,/coins balance/);
 assert.match(messages,/bank balance/);
 assert.match(messages,/malformed item entry/);
 assert.match(messages,/Active dungeon key/);
 assert.match(messages,/Dungeon battle enemy state/);
});

test('diagnostics safely report a malformed database root',()=>{
 const report=inspectDatabase(null);
 assert.equal(report.players,0);
 assert.equal(report.dragons,0);
 assert.ok(report.issues.some(issue=>issue.message.includes('database must be an object')));
});


test('diagnostics detect creature IDs shared across different player accounts',()=>{
 const dragon={id:'shared-id',species:'Night Fury',level:10,hp:100,maxHp:100,attack:20,defense:10,speed:15,moves:Array.from({length:4},(_,i)=>({name:'Move '+i,pp:10,maxPP:10}))};
 const db={players:{first:{dragons:[dragon],party:['shared-id'],den:[]},second:{dragons:[{...dragon}],party:['shared-id'],den:[]}}};
 const report=inspectDatabase(db);
 assert.ok(report.issues.some(issue=>issue.message.includes('another player')));
});

test('diagnostics detect missing moves, unknown species, invalid progression and broken dungeon lifecycle',()=>{
 const creature=dragon('broken');
 delete creature.moves;
 creature.species='Unknown Creature';
 creature.xp=-4;
 creature.evolutionStage=8;
 const report=inspectDatabase({players:{player1:{
  dragons:[creature],party:['broken'],den:[],activeDungeon:'blue',dungeonFloor:16,
  dungeonBattle:{enemy:{species:'Wrong Gate Beast',dungeonKey:'red',hp:50,maxHp:100}}
 }}});
 const messages=report.issues.map(issue=>issue.message).join('\n');
 assert.match(messages,/missing from the active bestiary/);
 assert.match(messages,/missing its move loadout/);
 assert.match(messages,/XP is not a safe/);
 assert.match(messages,/evolution stage/);
 assert.match(messages,/floor is outside/);
 assert.match(messages,/different gate/);
});

test('diagnostics flag orphaned dungeon battles and invalid floor state',()=>{
 const report=inspectDatabase({players:{player1:{
  dragons:[],party:[],den:[],dungeonBattle:{enemy:{hp:10,maxHp:20,dungeonKey:'blue'}}
 }}});
 assert.ok(report.issues.some(issue=>issue.message.includes('without an active dungeon')));
});
