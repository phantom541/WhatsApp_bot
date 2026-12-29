import test from 'node:test';
import assert from 'node:assert/strict';
import {awardXp} from '../lib/progression.js';

test('dragon automatically ascends when reaching level 10',()=>{
 const d={id:'auto-one',species:'Skrill',dragonClass:'Strike',level:9,xp:0,hp:50,maxHp:50,attack:10,defense:5,speed:6};
 awardXp(d,110);
 assert.equal(d.level,10);
 assert.equal(d.species,'Ascended Skrill');
 assert.equal(d.evolutionStage,1);
 assert.equal(d.baseSpecies,'Skrill');
 assert.ok(d.maxHp>65);
 assert.ok(d.attack>13);
 assert.ok(d.defense>=7);
 assert.ok(d.speed>7);
});

test('dragon automatically reaches later ascension stages at level 30 and 60',()=>{
 const d={id:'auto-two',species:'Skrill',dragonClass:'Strike',level:9,xp:0,hp:50,maxHp:50,attack:10,defense:5,speed:6};
 awardXp(d,200000);
 assert.equal(d.level,100);
 assert.equal(d.species,'Primal Skrill');
 assert.equal(d.evolutionStage,3);
});
