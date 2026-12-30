import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattleState,touchBattleState,finishBattleState,isActiveBattleState} from '../lib/battle-state.js';

test('battle state creates a serializable active record with stable timestamps',()=>{
 const battle=createBattleState({kind:'pvp',now:100,player:'a',opponent:'b',turn:'a'});
 assert.deepEqual(battle,{kind:'pvp',status:'active',startedAt:100,lastActionAt:100,player:'a',opponent:'b',turn:'a'});
 assert.equal(JSON.parse(JSON.stringify(battle)).turn,'a');
 assert.equal(isActiveBattleState(battle),true);
});

test('battle activity updates last action without changing start time',()=>{
 const battle=createBattleState({kind:'dungeon',now:100});
 assert.equal(touchBattleState(battle,250),true);
 assert.equal(battle.startedAt,100);
 assert.equal(battle.lastActionAt,250);
});

test('finished battle cannot be touched or finished twice',()=>{
 const battle=createBattleState({kind:'wild',now:100});
 assert.equal(finishBattleState(battle,{now:300,reason:'victory'}),true);
 assert.equal(finishBattleState(battle,{now:400}),false);
 assert.equal(touchBattleState(battle,500),false);
 assert.equal(battle.status,'finished');
 assert.equal(battle.finishedAt,300);
 assert.equal(battle.finishReason,'victory');
 assert.equal(isActiveBattleState(battle),false);
});

test('battle state rejects invalid kinds and timestamps',()=>{
 assert.throws(()=>createBattleState({kind:'',now:1}),/kind/);
 assert.throws(()=>createBattleState({kind:'pvp',now:NaN}),/timestamp/);
 const battle=createBattleState({kind:'pvp',now:1});
 assert.throws(()=>touchBattleState(battle,-1),/timestamp/);
 assert.throws(()=>finishBattleState(battle,{now:Infinity}),/timestamp/);
});
