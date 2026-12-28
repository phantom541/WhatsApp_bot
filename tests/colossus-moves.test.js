import test from 'node:test';
import assert from 'node:assert/strict';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {COLOSSUS_MOVES} from '../lib/colossus-moves.js';
import {speciesMoves,ensureMoves} from '../lib/moves.js';
import {useMove} from '../lib/combat.js';
test('seven beasts each have six unique, valid and overpowering moves',()=>{
 assert.equal(COLOSSI.length,7);
 for(const beast of COLOSSI){const moves=COLOSSUS_MOVES[beast.id];assert.equal(moves.length,6);assert.equal(new Set(moves.map(m=>m.name)).size,6);assert.ok(moves.every(m=>m.power>=220&&m.accuracy>=65&&m.accuracy<=100));}
});
test('Colossus party loadout exposes exactly six slots',()=>{
 const d=createColossus(0);ensureMoves(d);assert.equal(d.moves.length,6);assert.equal(speciesMoves(d).length,6);assert.equal(d.moves[5].name,COLOSSUS_MOVES.lycagon[5].name);
});
test('captured Colossus can select the sixth move in combat',()=>{
 const d=createColossus(0);d.speed=999;const p={dragons:[d],party:[d.id],activeDragonId:d.id,activeEncounter:{species:'Training Target',level:1,hp:9999,maxHp:9999,attack:1,defense:1,speed:1}};
 const result=useMove(p,6);assert.equal(result.error,undefined);assert.equal(result.move,COLOSSUS_MOVES.lycagon[5].name);
});
