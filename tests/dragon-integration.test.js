import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL_DRAGON_SPECIES,createStarter,dragonSpeciesInfo,isDragonTradable} from '../lib/dragons.js';
import {BOOK_DRAGONS} from '../lib/book-species.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {generateWild,REGIONS} from '../lib/regions.js';
import {hasStarter} from '../lib/eligibility.js';
import {awardXp} from '../lib/progression.js';
import {ensureMoves,signatureMove} from '../lib/moves.js';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {evolveDragon} from '../lib/ascension.js';

test('franchise legendary rarity is preserved',()=>{
 assert.equal(dragonSpeciesInfo('Night Fury').rarity,'Legendary');
 assert.equal(dragonSpeciesInfo('Night Fury').powerTier,5);
});
test('all catalog species are capturable and recruitable',()=>{
 for(const species of ALL_DRAGON_SPECIES){
  const d=createCapturedDragon({species:species.species,level:5,maxHp:80,attack:20});
  assert.ok(d,species.species);
  assert.equal(d.species,species.species);
  assert.equal(d.rarity,species.rarity);
  assert.equal(d.powerTier,species.powerTier);
  assert.ok(d.attack>0&&d.defense>0&&d.speed>0);
  ensureMoves(d);
  assert.equal(d.moves.length,4);
 }
});
test('book species are included in encounter catalog',()=>{
 assert.ok(BOOK_DRAGONS.length>=100);
 for(const d of BOOK_DRAGONS)assert.ok(dragonSpeciesInfo(d.species),d.species);
});
test('starters begin weak but improve faster at high levels',()=>{
 const d=createStarter('Night Terror');
 assert.ok(d.hp<=35&&d.attack<=6&&d.defense<=5);
 const before={hp:d.maxHp,attack:d.attack,defense:d.defense,speed:d.speed};
 awardXp(d,200000);
 assert.equal(d.level,100);
 assert.ok(d.maxHp>before.hp+400);
 assert.ok(d.attack>before.attack+200);
 assert.ok(d.defense>before.defense+40);
 assert.ok(d.speed>before.speed+60);
});
test('creator-bound Red Fury is not tradable or mistaken for starter',()=>{
 const d=createCapturedDragon({species:'Red Fury',level:25,maxHp:500,attack:100});
 assert.equal(d.rarity,'Legendary');
 assert.equal(signatureMove(d).name,'Crimson Stormfire');
 d.creatorBound=true;
 assert.equal(isDragonTradable(d),false);
 assert.equal(hasStarter({dragons:[d]}),false);
 assert.equal(hasStarter({dragons:[d,createStarter('Night Terror')]}),true);
});
test('Red Fury cannot enter regular rarity pools',()=>{
 for(const region of Object.keys(REGIONS))for(let i=0;i<20;i++){
  const d=generateWild(region);
  assert.ok(dragonSpeciesInfo(d.species));
  assert.equal(d.rarity,dragonSpeciesInfo(d.species).rarity);
 }
});

test('level milestones queue new moves while keeping four equipped',()=>{
 const d=createStarter('Night Terror');
 awardXp(d,200000);
 assert.equal(d.level,100);
 assert.equal(d.moves.length,4);
 assert.ok(d.pendingMoveLearn?.move?.name);
 assert.ok(d.pendingMoveQueue.length>0);
});
test('every Colossus has exactly six available moves and all six equipped',()=>{
 for(let i=0;i<COLOSSI.length;i++){
  const beast=createColossus(i);
  assert.equal(colossusMoves(beast).length,6,beast.species);
  ensureMoves(beast);
  assert.equal(beast.moves.length,6,beast.species);
 }
});


test('captured dragon factory normalizes invalid encounter stats and always equips moves',()=>{
 const d=createCapturedDragon({
  species:'Night Fury',level:Infinity,maxHp:NaN,attack:Infinity,defense:-50,speed:'not-a-number'
 });
 assert.equal(d.level,1);
 assert.ok(Number.isFinite(d.maxHp)&&d.maxHp>0);
 assert.ok(Number.isFinite(d.attack)&&d.attack>0);
 assert.ok(Number.isFinite(d.defense)&&d.defense>0);
 assert.ok(Number.isFinite(d.speed)&&d.speed>0);
 assert.equal(d.hp,d.maxHp);
 assert.equal(d.moves.length,4);
 assert.ok(d.moves.every(move=>Number.isFinite(move.pp)&&move.pp>0&&move.pp===move.maxPP));
});

test('captured dragon factory bounds extreme imported stats',()=>{
 const d=createCapturedDragon({species:'Gronckle',level:999,maxHp:1e99,attack:1e99,defense:1e99,speed:1e99});
 assert.equal(d.level,100);
 assert.equal(d.maxHp,1000000);
 assert.equal(d.attack,1000000);
 assert.equal(d.defense,1000000);
 assert.equal(d.speed,1000000);
 assert.equal(createCapturedDragon({species:'not a real dragon'}),null);
});


test('manual evolution refreshes the move pool and remaps pending unlocks',()=>{
 const d=createStarter('Night Terror');
 d.level=10;
 ensureMoves(d);
 d.pendingMoveLearn={move:{name:'old form move'},unlockedAt:10,token:'old-token'};
 d.pendingMoveQueue=[{move:{name:'another old move'},unlockedAt:20,token:'old-token-2'}];
 const player={dragons:[d],inventory:['strikestone']};
 const result=evolveDragon(player,1,'strikestone');
 assert.equal(result.error,undefined);
 assert.equal(d.species,'Ascended Night Terror');
 assert.equal(d.moves.length,4);
 assert.equal(d.moves[3].name,signatureMove(d).name);
 assert.ok(d.pendingMoveLearn?.move?.name);
 assert.ok(d.pendingMoveLearn.move.name.includes('Ascended Night Terror'));
 assert.equal(d.pendingMoveQueue?.length,1);
 assert.ok(d.pendingMoveQueue[0].move.name.includes('Ascended Night Terror'));
 assert.equal(player.inventory.length,0);
});

test('automatic evolution refreshes equipped moves for the new species identity',()=>{
 const d=createStarter('Night Terror');
 awardXp(d,200000);
 assert.equal(d.species,'Primal Night Terror');
 assert.equal(d.moves.length,4);
 assert.equal(d.moves[3].name,signatureMove(d).name);
 assert.ok(d.moves.every(move=>move.name.includes('Primal Night Terror')));
});
