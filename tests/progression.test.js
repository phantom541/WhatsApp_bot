import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveBattle} from '../lib/hunting.js';
import {awardXp,xpNeeded,MAX_LEVEL,MOVE_LEVELS} from '../lib/progression.js';

function dragon(level=9,xp=269){
 return {id:'d1',species:'Deadly Nadder',dragonClass:'Sharp',level,xp,hp:50,maxHp:50,attack:100,defense:5,speed:5,moves:[]};
}

test('hunt victory uses shared progression and unlocks milestone moves',()=>{
 const d=dragon(),p={dragons:[d],coins:0,xp:0,riderLevel:1,riderPhase:1,riderXp:0};
 const result=resolveBattle(p,{level:5,hp:1,attack:1});
 assert.equal(result.victory,true);
 assert.equal(d.level,10);
 assert.equal(result.levels.includes(10),true);
 assert.equal(d.maxHp>50,true);
 assert.ok(d.pendingMoveLearn||d.pendingMoveQueue?.length);
 assert.equal(p.riderXp>0||p.riderLevel>1,true);
 assert.equal(p.xp,result.xp);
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
 assert.equal(levels.length,MOVE_LEVELS.length);
});
\ntest('XP requirements scale smoothly and reduce late-game grind',()=>{\n assert.equal(xpNeeded(1),30);\n assert.equal(xpNeeded(10),120);\n assert.equal(xpNeeded(50),520);\n assert.equal(xpNeeded(99),1010);\n});\n