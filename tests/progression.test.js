import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveBattle} from '../lib/hunting.js';
import {awardXp,xpNeeded,MAX_LEVEL,MOVE_LEVELS} from '../lib/progression.js';

function dragon(level=9,xp=109){
 return {id:'d1',species:'Deadly Nadder',dragonClass:'Sharp',level,xp,hp:50,maxHp:50,attack:100,defense:5,speed:5,moves:[]};
}

test('hunt victory uses shared progression and unlocks moves at random learn levels',()=>{
 const d=dragon(),p={dragons:[d],coins:0,xp:0,riderLevel:1,riderPhase:1,riderXp:0};
 const result=resolveBattle(p,{level:5,hp:1,attack:1});
 assert.equal(result.victory,true);
 assert.equal(d.level,10);
 assert.equal(result.levels.includes(10),true);
 assert.equal(d.maxHp>50,true);
 assert.equal(p.riderXp>0||p.riderLevel>1,true);
 assert.equal(p.xp,result.xp);
 // Moves now unlock at the species random learn levels, so gain enough XP
 // to pass at least one of them and check the pending lesson exists.
 awardXp(d,500000);
 assert.equal(d.level,100);
 assert.ok(d.pendingMoveLearn||d.pendingMoveQueue?.length);
});

test('shared progression caps dragon level at 100 and clears overflow XP',()=>{
 const d=dragon(MAX_LEVEL,999999);
 awardXp(d,1000000);
 assert.equal(d.level,MAX_LEVEL);
 assert.equal(d.xp,0);
});

test('shared progression can process multiple level-ups in one XP award',()=>{
 const d=dragon(1,0);
 const levels=awardXp(d,200000);
 assert.equal(d.level,MAX_LEVEL);
 assert.equal(d.xp,0);
 assert.ok(levels.length>=MOVE_LEVELS.length);
 for(const milestone of MOVE_LEVELS)assert.ok(levels.includes(milestone),'missing milestone '+milestone);
});

test('XP requirements scale smoothly and reduce late-game grind',()=>{
 assert.equal(xpNeeded(1),30);
 assert.equal(xpNeeded(10),120);
 assert.equal(xpNeeded(50),520);
 assert.equal(xpNeeded(99),1010);
});


test('XP awards reject invalid amounts without corrupting progression',()=>{
 const d=dragon(9,109);
 for(const amount of [0,-1,NaN,Infinity,-Infinity,'100']){
  assert.deepEqual(awardXp(d,amount),[]);
  assert.equal(d.level,9);
  assert.equal(d.xp,109);
 }
});

test('XP awards normalize legacy saved XP and invalid levels safely',()=>{
 const d=dragon(Infinity,'109');
 const levels=awardXp(d,1);
 assert.equal(d.level,3);
 assert.equal(d.xp,40);
 assert.deepEqual(levels,[]);
 const legacy=dragon(9,'109');
 assert.deepEqual(awardXp(legacy,1),[10]);
 assert.equal(legacy.level,10);
 assert.equal(legacy.xp,0);
});
