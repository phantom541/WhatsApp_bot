import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpawn,claimEncounter,beginBattle,touchBattle,touchBattleAfterAction,expireWorld,world,SPAWN_LIFETIME,SPAWN_PROTECTION,BATTLE_IDLE} from '../lib/world-events.js';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {BESTIARY,dungeonEnemy} from '../lib/dungeon-combat.js';
const group='test@g.us',a='a@s.whatsapp.net',b='b@s.whatsapp.net',dragon={id:'d1',species:'Night Fury',hp:100};
test('spawner owns first two minutes, then anyone can challenge',()=>{const db={players:{}};assert.equal(createSpawn(db,group,dragon,a,true,1000),true);assert.equal(createSpawn(db,group,dragon,b,false,1000),false);assert.match(claimEncounter(db,group,b,1000).error,/reserved/);assert.equal(claimEncounter(db,group,b,1000+SPAWN_PROTECTION).encounter.species,'Night Fury');});
test('five-minute despawn stops once a battle begins',()=>{const db={players:{[a]:{activeEncounter:{...dragon}}}};createSpawn(db,group,dragon,a,true,1000);assert.equal(beginBattle(db,group,a,'wild',1000+SPAWN_LIFETIME-1000),true);assert.equal(beginBattle(db,group,b,'wild',1000+SPAWN_LIFETIME-900),false);assert.ok(expireWorld(db,1000+SPAWN_LIFETIME+1000).every(e=>!e.text.includes('disappeared')));assert.ok(world(db).spawns[group]);touchBattle(db,group,a,1000+SPAWN_LIFETIME+1000);const events=expireWorld(db,1000+SPAWN_LIFETIME+1000+BATTLE_IDLE);assert.ok(events.some(e=>e.text.includes('fled')));assert.equal(world(db).spawns[group],undefined);assert.equal(db.players[a].activeEncounter,null);});
test('idle battle expiry does not announce a spawn it already removed',()=>{const db={players:{[a]:{activeEncounter:{...dragon}}}};createSpawn(db,group,dragon,a,true,1000);beginBattle(db,group,a,'wild',1000);const events=expireWorld(db,1000+BATTLE_IDLE);assert.equal(events.length,1);assert.match(events[0].text,/fled/);assert.equal(world(db).spawns[group],undefined);});
test('uncontested dragon despawns after five minutes',()=>{const db={};createSpawn(db,group,dragon,a,false,1000);assert.equal(expireWorld(db,1000+SPAWN_LIFETIME).length,1);assert.equal(world(db).spawns[group],undefined);});
test('seven playable colossi and ten-floor dungeon bosses',()=>{assert.equal(COLOSSI.length,7);assert.ok(createColossus(0).isColossus);assert.equal(Object.keys(BESTIARY).length,15);for(const key of Object.keys(BESTIARY)){assert.equal(BESTIARY[key].mobs.length,14);assert.equal(dungeonEnemy(key,15).boss,true);assert.equal(dungeonEnemy(key,1).boss,false);}});

import {enemyTurn,useMove} from '../lib/combat.js';
import {createStarter} from '../lib/dragons.js';
import {ensureMoves} from '../lib/moves.js';
test('wild battle enemy turn flags fainted active dragon for manual switch without ending encounter',()=>{const d=createStarter('Night Terror');d.hp=1;d.attack=1;d.defense=0;ensureMoves(d);const reserve=createStarter('Gronckle');reserve.id='reserve';reserve.hp=100;const p={dragons:[d,reserve],party:[d.id,reserve.id],activeDragonId:d.id,activeEncounter:{id:'wild-1',species:'Wild Test Dragon',level:3,hp:999,maxHp:999,attack:100,speed:999}};let result;for(let attempt=0;attempt<50;attempt++){result=enemyTurn(p,p.activeEncounter);if(result.needsSwitch)break;}assert.equal(result.exhausted,true);assert.equal(result.needsSwitch,true);assert.equal(p.activeEncounter.id,'wild-1');assert.equal(p.pendingBattleSwitch,undefined);});
test('useMove pauses and records manual switch when enemy counter faints active dragon',()=>{const d=createStarter('Night Terror');d.hp=100;d.speed=1;const reserve=createStarter('Gronckle');reserve.id='reserve';reserve.hp=100;ensureMoves(d);const p={dragons:[d,reserve],party:[d.id,reserve.id],activeDragonId:d.id,activeEncounter:{id:'wild-2',species:'Wild Test Dragon',level:3,hp:999,maxHp:999,attack:10000,speed:999,moves:[{name:'Test',type:'mystic',power:1,accuracy:100}]}};const result=useMove(p,1);if(result.needsSwitch){assert.equal(p.pendingBattleSwitch.encounterId,'wild-2');assert.equal(p.activeEncounter.id,'wild-2');}else assert.ok(d.hp>0);});


test('rejected battle actions do not refresh the inactivity deadline',()=>{
 const db={players:{[a]:{}}};
 assert.equal(beginBattle(db,group,a,'wild',1000),true);
 const battle=world(db).battles[group];
 assert.equal(battle.lastActionAt,1000);
 assert.equal(touchBattleAfterAction(db,group,a,{error:'Move has no PP.'},5000),false);
 assert.equal(battle.lastActionAt,1000);
 assert.equal(touchBattleAfterAction(db,group,a,{damage:12},6000),true);
 assert.equal(battle.lastActionAt,6000);
});
