import test from 'node:test';
import assert from 'node:assert/strict';
import {createDungeonParty,joinDungeonParty,leaveDungeonParty,dungeonPartyInfo,startDungeonParty,activeDungeonPartyRun} from '../lib/dungeon-parties.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {ensureMoves} from '../lib/moves.js';
import {world,expireWorld} from '../lib/world-events.js';

const group='120363000000000000@g.us';
function rider(id,gate='blue',floor=1){
 const dragon={id:'dragon-'+id,species:'Night Fury',dragonClass:'strike',level:100,hp:100000,maxHp:100000,attack:1,defense:100000,speed:10000,moves:[]};
 ensureMoves(dragon);
 return {username:id,whatsappName:id,dragons:[dragon],party:[dragon.id],den:[],activeDragonId:dragon.id,activeDungeon:gate,dungeonFloor:floor,coins:100000,inventory:[]};
}
function setup(){
 const db={players:{leader:rider('leader'),member:rider('member'),third:rider('third'),fourth:rider('fourth'),fifth:rider('fifth')},guilds:{},territories:{},worldEvents:{}};
 return db;
}
test('co-op dungeon parties are group-only, limited to four and require the same gate and floor',()=>{
 const db=setup();
 assert.match(createDungeonParty(db,'private@s.whatsapp.net','leader').error,/WhatsApp group/);
 assert.equal(createDungeonParty(db,group,'leader').ok,true);
 assert.equal(joinDungeonParty(db,group,'member').ok,true);
 assert.equal(joinDungeonParty(db,group,'third').ok,true);
 assert.equal(joinDungeonParty(db,group,'fourth').ok,true);
 assert.match(joinDungeonParty(db,group,'fifth').error,/limited to 4/);
 db.dungeonParties[group].members.pop();
 db.players.fifth.activeDungeon='red';
 assert.match(joinDungeonParty(db,group,'fifth').error,/same dungeon/);
 assert.equal(dungeonPartyInfo(db,group).members.length,3);
 db.dungeonParties[group].members.pop();
 db.players.fifth.activeDungeon='red';
 assert.match(joinDungeonParty(db,group,'fifth').error,/same dungeon/);
});
test('only the party leader can start and all participants share one persisted enemy',()=>{
 const db=setup();
 createDungeonParty(db,group,'leader');joinDungeonParty(db,group,'member');
 assert.match(startDungeonParty(db,group,'member').error,/only the dungeon party leader/i);
 const started=startDungeonParty(db,group,'leader',1234);
 assert.equal(started.ok,true);
 const run=activeDungeonPartyRun(db,group,'member');
 assert.equal(run.id,started.run.id);
 assert.equal(world(db).battles[group].kind,'dungeon-party');
 assert.deepEqual(world(db).battles[group].members,['leader','member']);
 assert.equal(db.players.leader.dungeonBattle.runId,run.id);
 assert.equal(db.players.member.dungeonBattle.runId,run.id);
 run.enemy.hp=run.enemy.maxHp=1000000;
 const first=dungeonFight(db.players.leader,1,db,run,'leader');
 const afterFirst=run.enemy.hp;
 const second=dungeonFight(db.players.member,1,db,run,'member');
 assert.ok(first.coop);
 assert.ok(second.coop);
 assert.ok(afterFirst<1000000);
 assert.ok(run.enemy.hp<afterFirst,'second rider must hit the same shared enemy HP');
 assert.equal(db.players.member.dungeonBattle.enemy.hp,run.enemy.hp);
});
test('leader departure transfers an open party and idle shared runs clear every participant',()=>{
 const db=setup();
 createDungeonParty(db,group,'leader');joinDungeonParty(db,group,'member');
 const left=leaveDungeonParty(db,group,'leader');
 assert.equal(left.ok,true);
 assert.equal(dungeonPartyInfo(db,group).members.find(x=>x.leader).id,'member');
 assert.equal(joinDungeonParty(db,group,'third').ok,true);
 const started=startDungeonParty(db,group,'member',1000);
 assert.equal(started.ok,true);
 const events=expireWorld(db,1000+121000);
 assert.equal(events.length,1);
 assert.equal(db.dungeonRuns?.[group],undefined);
 assert.equal(db.dungeonParties?.[group],undefined);
 for(const id of ['leader','member']){
  assert.equal(db.players[id].activeDungeon,null);
  assert.equal(db.players[id].dungeonBattle,null);
 }
});
