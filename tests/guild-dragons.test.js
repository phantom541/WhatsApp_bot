import test from 'node:test';
import assert from 'node:assert/strict';
import {GUILD_DRAGONS,createGuildDragon,issueGuildDragon,guildDragonStockStatus,transferGuildDragons,releaseGuildDragons} from '../lib/guild-dragons.js';
import {combatStats} from '../lib/dragon-combat-profile.js';
import {ensureMoves} from '../lib/moves.js';
import {awardXp} from '../lib/progression.js';

function setup(){
 const leader={dragons:[],party:[],den:[],coins:0};
 const db={players:{leader},guilds:{g1:{id:'g1',name:'Test Guild',leader:'leader',members:['leader'],guildDragons:[]}}};
 return {db,guild:db.guilds.g1,leader};
}
test('Guild Dragon roster has exactly three planned species and six copies each',()=>{
 assert.deepEqual(Object.values(GUILD_DRAGONS).map(entry=>entry.species),['Voidark','Voltharion','Aetherion Omega']);
 const status=guildDragonStockStatus({});assert.equal(status.length,3);
 assert.ok(status.every(item=>item.total===6&&item.remaining===6));
});
test('T6 and TS Guild Dragon stats scale from level-100 T5 templates',()=>{
 for(const [key,entry] of Object.entries(GUILD_DRAGONS)){
  const dragon=createGuildDragon(entry.species,'g1','leader','GD-'+key);
  const base=combatStats(entry.species,entry.classKey,100,5);
  const multiplier=entry.tier==='TS'?1.5:1.35;
  assert.equal(dragon.maxHp,Math.round(base.maxHp*multiplier));
  assert.equal(dragon.attack,Math.round(base.attack*multiplier));
  assert.equal(dragon.defense,Math.round(base.defense*multiplier));
  assert.equal(dragon.speed,Math.round(base.speed*multiplier));
  assert.equal(dragon.level,100);assert.equal(dragon.moves.length,4);
 }
});
test('six copies can be issued, and the seventh is permanently rejected',()=>{
 const {db,guild,leader}=setup();
 for(let i=0;i<6;i++)assert.equal(issueGuildDragon(db,guild,'Voidark').ok,true);
 const seventh=issueGuildDragon(db,guild,'Voidark');
 assert.match(seventh.error,/SOLD OUT/);
 assert.equal(guild.guildDragons.length,6);assert.equal(leader.dragons.length,6);
 assert.equal(guildDragonStockStatus(db).find(item=>item.species==='Voidark').remaining,0);
 assert.equal(new Set(leader.dragons.map(item=>item.id)).size,6);
});
test('Guild Dragons keep their exact moves and do not level up',()=>{
 const dragon=createGuildDragon('Voidark','g1','leader','GD-TEST');
 const names=dragon.moves.map(move=>move.name);
 dragon.moves[0].pp=3;ensureMoves(dragon);
 assert.deepEqual(dragon.moves.map(move=>move.name),names);
 assert.equal(dragon.moves[0].pp,3);
 assert.deepEqual(awardXp(dragon,500),[]);
 assert.equal(dragon.level,100);assert.equal(dragon.xp,0);assert.equal(dragon.totalXp,0);
});
test('Guild Dragon copies follow leadership and safely release on disband',()=>{
 const {db,guild,leader}=setup();
 db.players.next={dragons:[],party:[],den:[],coins:0};
 const issued=issueGuildDragon(db,guild,'Voltharion');assert.equal(issued.ok,true);
 assert.equal(transferGuildDragons(db,guild,'leader','next'),1);
 assert.equal(leader.dragons.length,0);assert.equal(db.players.next.dragons.length,1);
 assert.equal(guild.guildDragons[0].ownerPlayerId,'next');
 assert.equal(releaseGuildDragons(db,guild,'next'),1);
 assert.equal(guild.guildDragons.length,0);
 assert.equal(db.players.next.dragons[0].guildBound,false);
});
