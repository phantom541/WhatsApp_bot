import test from 'node:test';
import assert from 'node:assert/strict';
import {spendMovePP,speciesMoves} from '../lib/moves.js';
import {COLOSSUS_MOVES} from '../lib/colossus-moves.js';

test('a 10 PP move spends exactly one PP on use',()=>{
 const move={name:'Test Technique',pp:10,maxPP:10};
 assert.equal(spendMovePP(move),true);
 assert.equal(move.pp,9);
});

test('legacy string PP is normalized and spends one, not zero or all',()=>{
 const move={name:'Legacy Technique',pp:'10',maxPP:10};
 assert.equal(spendMovePP(move),true);
 assert.equal(move.pp,9);
});

test('a move at zero PP cannot be used or go negative',()=>{
 const move={name:'Empty Technique',pp:0,maxPP:10};
 assert.equal(spendMovePP(move),false);
 assert.equal(move.pp,0);
});

test('missing PP is initialized to max PP and spends one',()=>{
 const move={name:'Uninitialized Technique',maxPP:10};
 assert.equal(spendMovePP(move),true);
 assert.equal(move.pp,9);
});

test('generated dragon and Colossus techniques never have fewer than five PP',()=>{
 for(const dragonClass of ['strike','stoker','boulder','mystery','tidal','sharp','tracker']){
  for(const move of speciesMoves({species:'PP Audit Dragon',dragonClass,level:1}))assert.ok(Number(move.maxPP??move.pp)>=5,move.name);
 }
 for(const moves of Object.values(COLOSSUS_MOVES))for(const move of moves)assert.ok(move.maxPP>=5,move.name);
});
