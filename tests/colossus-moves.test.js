import test from 'node:test';
import assert from 'node:assert/strict';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {COLOSSUS_MOVES,colossusMoves} from '../lib/colossus-moves.js';
import {speciesMoves,ensureMoves} from '../lib/moves.js';
import {useMove} from '../lib/combat.js';
test('seven beasts each have six unique, valid and overpowering moves',()=>{
 assert.equal(COLOSSI.length,7);
 for(const beast of COLOSSI){const moves=COLOSSUS_MOVES[beast.id];assert.equal(moves.length,6);assert.equal(new Set(moves.map(m=>m.name)).size,6);assert.ok(moves.every(m=>m.power>=220&&m.accuracy>=65&&m.accuracy<=100));assert.equal(Math.min(...moves.map(m=>m.maxPP)),5);}
});
test('Colossus party loadout exposes exactly six slots',()=>{
 const d=createColossus(0);ensureMoves(d);assert.equal(d.moves.length,6);assert.equal(speciesMoves(d).length,6);assert.equal(d.moves[5].name,COLOSSUS_MOVES.lycagon[5].name);
});
test('captured Colossus can select the sixth move in combat',()=>{
 const d=createColossus(0);d.speed=999;const p={dragons:[d],party:[d.id],activeDragonId:d.id,activeEncounter:{species:'Training Target',level:1,hp:9999,maxHp:9999,attack:1,defense:1,speed:1}};
 const result=useMove(p,6);assert.equal(result.error,undefined);assert.equal(result.move,COLOSSUS_MOVES.lycagon[5].name);
});
test('legacy Colossus loadout with missing max PP restores canonical max values and preserves current PP',()=>{
 const index=COLOSSI.findIndex(beast=>beast.id==='death'),d=createColossus(index);
 d.moves=COLOSSUS_MOVES.death.map((move,i)=>({name:move.name,power:move.power,accuracy:move.accuracy,type:move.type,pp:[0,0,0,0,7,2][i]}));
 const moves=colossusMoves(d);
 assert.deepEqual(moves.map(move=>[move.pp,move.maxPP]),[[0,16],[0,14],[0,12],[0,10],[7,8],[2,5]]);
 assert.equal(d.moves[0].maxPP,16);
});
test('legacy Colossus PP repair persists spent PP through combat',()=>{
 const index=COLOSSI.findIndex(beast=>beast.id==='death'),d=createColossus(index);d.speed=999;
 d.moves=COLOSSUS_MOVES.death.map((move,i)=>({name:move.name,power:move.power,accuracy:move.accuracy,type:move.type,pp:[0,0,0,0,7,2][i]}));
 const p={dragons:[d],party:[d.id],activeDragonId:d.id,activeEncounter:{species:'Training Target',level:1,hp:9999,maxHp:9999,attack:1,defense:1,speed:1}};
 const result=useMove(p,5);
 assert.equal(result.error,undefined);
 assert.equal(d.moves[4].pp,6);
 assert.equal(d.moves[4].maxPP,8);
});
test('valid depleted Colossus PP is preserved while canonical max PP is restored',()=>{
 const index=COLOSSI.findIndex(beast=>beast.id==='death'),d=createColossus(index);
 d.moves=COLOSSUS_MOVES.death.map((move,i)=>({...move,pp:i===4?7:i===5?2:move.pp,maxPP:i===4?8:i===5?5:move.maxPP}));
 const moves=colossusMoves(d);
 assert.equal(moves[4].pp,7);assert.equal(moves[4].maxPP,8);
 assert.equal(moves[5].pp,2);assert.equal(moves[5].maxPP,5);
});
