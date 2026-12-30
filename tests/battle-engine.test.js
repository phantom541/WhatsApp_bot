import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateAccuracy,calculateDamage,resolveAttack} from '../lib/battle-engine.js';

test('battle engine accuracy applies speed adjustment and clamps safely',()=>{
 assert.equal(calculateAccuracy({speed:100},{speed:0},{accuracy:90}),100);
 assert.equal(calculateAccuracy({speed:0},{speed:1000},{accuracy:90}),72);
 assert.equal(calculateAccuracy({speed:0},{speed:0},{accuracy:1}),35);
});
test('damage calculation is finite, minimum one and respects matchup multiplier',()=>{
 const result=calculateDamage({attack:30},{defense:10},{power:20,type:'fire'},1,()=>({multiplier:2,label:'super effective'}));
 assert.equal(result.effectiveness,'super effective');
 assert.ok(Number.isFinite(result.damage)&&result.damage>=1);
 assert.equal(calculateDamage({attack:0},{defense:999},{power:0}).damage,1);
});
test('shared attack resolver deterministically handles hit, miss, variance and HP persistence',()=>{
 const defender={hp:100,defense:0,speed:0};
 const hit=resolveAttack({attacker:{attack:50,speed:0},defender,move:{power:30,accuracy:100},roll:n=>n-1,variance:2});
 assert.equal(hit.miss,false);
 assert.equal(defender.hp,100-hit.damage);
 const before=defender.hp;
 const miss=resolveAttack({attacker:{attack:50,speed:0},defender,move:{power:30,accuracy:35},roll:()=>99});
 assert.equal(miss.miss,true);
 assert.equal(miss.damage,0);
 assert.equal(defender.hp,before);
});
