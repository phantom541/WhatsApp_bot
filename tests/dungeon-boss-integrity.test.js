import test from 'node:test';
import assert from 'node:assert/strict';
import {DUNGEONS} from '../lib/dungeons.js';
import {BESTIARY,BOSS_MOVES,BOSS_PROFILES,BOSS_SPECIALS,dungeonEnemy,dungeonCounterDamage,isValidDungeonBattle} from '../lib/dungeon-combat.js';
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


test('dungeon counterattacks scale for dragons and Colossi without one-damage fallbacks',()=>{
 for(const [key,profile] of Object.entries(BOSS_PROFILES)){
  const enemy={...profile,level:100,dungeonKey:key};
  const move=['Test Boss Technique',500,100];
  const dragonDamage=dungeonCounterDamage(enemy,move,100,false,false);
  const colossusDamage=dungeonCounterDamage(enemy,move,100,true,false);
  const specialDamage=dungeonCounterDamage(enemy,move,100,true,true);
  assert.ok(dragonDamage>1,key+' dragon counter must exceed one damage');
  assert.ok(colossusDamage>1,key+' Colossus counter must exceed one damage');
  assert.ok(specialDamage>=colossusDamage,key+' boss special must not be weaker than normal counter');
 }
});

test('all dungeon floors generate finite enemies with positive combat stats',()=>{
 for(const key of Object.keys(DUNGEONS)){
  for(let floor=1;floor<=15;floor++){
   const enemy=dungeonEnemy(key,floor);
   for(const stat of ['hp','maxHp','attack','defense','speed']){
    assert.ok(Number.isFinite(enemy[stat])&&enemy[stat]>0,key+' floor '+floor+' invalid '+stat);
   }
   assert.equal(enemy.boss,floor===15);
  }
 }
});


test('persisted dungeon battles reject mismatched or malformed enemy state',()=>{
 const valid={kind:'dungeon',enemy:{...dungeonEnemy('blue',1)}};
 assert.equal(isValidDungeonBattle(valid,'blue'),true);
 assert.equal(isValidDungeonBattle(valid,'orange'),false);
 for(const mutate of [
  enemy=>{enemy.hp=enemy.maxHp+1;},
  enemy=>{enemy.hp=NaN;},
  enemy=>{enemy.attack=0;},
  enemy=>{enemy.species='';},
  enemy=>{enemy.dungeonKey='orange';},
  enemy=>{enemy.level=Infinity;}
 ]){
  const broken=structuredClone(valid);
  mutate(broken.enemy);
  assert.equal(isValidDungeonBattle(broken,'blue'),false);
 }
 assert.equal(isValidDungeonBattle({...valid,kind:'wild'},'blue'),false);
});
