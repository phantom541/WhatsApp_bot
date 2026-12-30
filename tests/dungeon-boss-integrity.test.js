import test from 'node:test';
import assert from 'node:assert/strict';
import {DUNGEONS} from '../lib/dungeons.js';
import {BESTIARY,BOSS_MOVES,BOSS_PROFILES,BOSS_SPECIALS,dungeonEnemy} from '../lib/dungeon-combat.js';
import {MONSTER_MOVES} from '../lib/dungeon-monster-moves.js';

test('every dungeon gate has complete boss battle data',()=>{
 const keys=Object.keys(DUNGEONS);
 assert.deepEqual(Object.keys(BESTIARY),keys,'bestiary keys must match portal keys');
 assert.deepEqual(Object.keys(BOSS_MOVES),keys,'every boss needs a move set');
 assert.deepEqual(Object.keys(BOSS_PROFILES),keys,'every boss needs explicit stats');
 assert.deepEqual(Object.keys(BOSS_SPECIALS),keys,'every boss needs a defined special');
 for(const key of keys){
  const profile=BOSS_PROFILES[key];
  for(const stat of ['hp','attack','defense','speed']){
   assert.ok(Number.isFinite(profile[stat])&&profile[stat]>0,key+' boss '+stat);
  }
  assert.equal(BOSS_MOVES[key].length,6,key+' boss must have six moves');
  for(const [name,power,accuracy] of BOSS_MOVES[key]){
   assert.ok(name&&power>0&&accuracy>=1&&accuracy<=100,key+' boss move '+name);
  }
  const boss=dungeonEnemy(key,15);
  assert.equal(boss.boss,true);
  assert.equal(boss.hp,profile.hp);
  assert.equal(boss.attack,profile.attack);
  assert.equal(boss.defense,profile.defense);
  assert.equal(boss.speed,profile.speed);
  assert.equal(boss.dungeonKey,key);
 }
});

test('every regular dungeon monster has five valid attacks',()=>{
 for(const [key,dungeon] of Object.entries(BESTIARY)){
  assert.equal(dungeon.mobs.length,14,key+' should define fourteen regular monsters');
  for(const species of dungeon.mobs){
   const moves=MONSTER_MOVES[species];
   assert.ok(Array.isArray(moves),key+' missing move table for '+species);
   assert.equal(moves.length,5,species+' should have five attacks');
   for(const [name,power,accuracy] of moves){
    assert.ok(name&&power>0&&accuracy>=1&&accuracy<=100,species+' invalid move '+name);
   }
  }
 }
});
