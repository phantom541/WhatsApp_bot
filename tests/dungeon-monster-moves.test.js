import test from 'node:test';
import assert from 'node:assert/strict';
import {BESTIARY,BOSS_MOVES,dungeonEnemy,dungeonCounterDamage} from '../lib/dungeon-combat.js';
import {MONSTER_MOVES} from '../lib/dungeon-monster-moves.js';

test('every dungeon monster has five distinct named attacks',()=>{
 const all=Object.values(BESTIARY).flatMap(d=>d.mobs);
 assert.equal(all.length,210);
 assert.equal(new Set(all).size,210);
 assert.equal(Object.keys(MONSTER_MOVES).length,210);
 const names=[];
 for(const species of all){
  const moves=MONSTER_MOVES[species];
  assert.equal(moves?.length,5,species);
  for(const [name,power,accuracy] of moves){
   assert.ok(name.length>2);
   assert.ok(power>0);
   assert.ok(accuracy>=1&&accuracy<=100);
   names.push(name);
  }
 }
 assert.equal(new Set(names).size,1050);
});
test('bosses keep six moves and regular monsters retain dungeon identity',()=>{
 for(const key of Object.keys(BESTIARY)){
  assert.equal(BOSS_MOVES[key].length,6);
  const monster=dungeonEnemy(key,1);
  assert.equal(monster.dungeonKey,key);
  assert.ok(BESTIARY[key].mobs.includes(monster.species));
  assert.equal(monster.boss,false);
  const boss=dungeonEnemy(key,15);
  assert.equal(boss.boss,true);
  assert.equal(boss.species,BESTIARY[key].boss);
 }
});

test('dungeon enemies hit hard enough and scale damage for dragons versus Colossi',()=>{
 const boss=dungeonEnemy('rose',15),move=BOSS_MOVES.rose[0];
 const dragonHit=dungeonCounterDamage(boss,move,120,false,false);
 const colossusHit=dungeonCounterDamage(boss,move,120,true,false);
 assert.ok(dragonHit>=5,'dragon damage must never collapse to 1');
 assert.ok(dragonHit>100,'dungeon boss should deal meaningful damage');
 assert.ok(colossusHit>=5,'Colossus damage must also be meaningful');
 assert.notEqual(colossusHit,dragonHit,'damage formula must recognize Colossus fighters');
 assert.ok(dungeonCounterDamage(boss,move,120,false,true)>dragonHit,'boss special should hit harder than normal');
});
