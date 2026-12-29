import test from 'node:test';
import assert from 'node:assert/strict';
import {BESTIARY,BOSS_MOVES,BOSS_PROFILES,BOSS_SPECIALS,dungeonEnemy} from '../lib/dungeon-combat.js';

const gates=['green','silver','gold','teal','crimson','white','azure','bronze','rose'];

test('Gates 7–15 have named endgame bosses with elite stat profiles',()=>{
 let previousHp=0;
 for(const key of gates){
  const boss=dungeonEnemy(key,15);
  const profile=BOSS_PROFILES[key];
  assert.equal(boss.boss,true);
  assert.equal(boss.species,BESTIARY[key].boss);
  assert.ok(profile.hp>previousHp);
  assert.equal(boss.hp,profile.hp);
  assert.equal(boss.maxHp,profile.hp);
  assert.equal(boss.attack,profile.attack);
  assert.equal(boss.defense,profile.defense);
  assert.equal(boss.speed,profile.speed);
  previousHp=profile.hp;
 }
});

test('each endgame boss has six high-power themed moves and a unique special',()=>{
 for(const key of gates){
  assert.equal(BOSS_MOVES[key].length,6);
  assert.ok(BOSS_MOVES[key].every(([name,power,accuracy])=>name&&power>=520&&accuracy>=70&&accuracy<=100));
  assert.ok(BOSS_SPECIALS[key].name);
  assert.ok(BOSS_SPECIALS[key].description.length>30);
 }
});

test('regular dungeon monsters keep the standard stat curve',()=>{
 const enemy=dungeonEnemy('green',14);
 assert.equal(enemy.boss,false);
 assert.equal(enemy.species,BESTIARY.green.mobs[13]);
 assert.ok(enemy.hp< BOSS_PROFILES.green.hp);
});
