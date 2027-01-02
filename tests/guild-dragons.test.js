import test from 'node:test';
import assert from 'node:assert/strict';
import {GUILD_DRAGONS,createGuildDragon,issueGuildDragon,guildDragonStockStatus,transferGuildDragons,releaseGuildDragons} from '../lib/guild-dragons.js';
import {strongestMythicalStats} from '../lib/dragon-combat-profile.js';
import {calculateDamage} from '../lib/battle-engine.js';
import {ensureMoves} from '../lib/moves.js';
import {awardXp} from '../lib/progression.js';
import {ensureCollection} from '../lib/collection.js';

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
test('T6 and TS Guild Dragon stats scale from level-100 T5 Mythical templates',()=>{
 const base=strongestMythicalStats(100,5);
 for(const [key,entry] of Object.entries(GUILD_DRAGONS)){
  const dragon=createGuildDragon(entry.species,'g1','leader','GD-'+key);
  const multiplier=entry.tier==='TS'?0.5:0.35;
  assert.equal(dragon.maxHp,Math.round(base.maxHp*multiplier));
  assert.equal(dragon.attack,Math.round(base.attack*multiplier));
  assert.equal(dragon.defense,Math.round(base.defense*multiplier));
  assert.equal(dragon.speed,Math.round(base.speed*multiplier));
  assert.equal(dragon.level,100);assert.equal(dragon.moves.length,4);
  assert.equal(dragon.powerLevel,dragon.maxHp+dragon.attack*2+dragon.defense*2+dragon.speed*2+dragon.crit*10+dragon.moves.reduce((sum,move)=>sum+move.power,0));
 }
});

test('existing Guild Dragon records migrate to Mythical-scaled stats and preserve HP ratio',()=>{
 const base=strongestMythicalStats(100,5);
 for(const [key,entry] of Object.entries(GUILD_DRAGONS)){
  const dragon=createGuildDragon(entry.species,'g1','leader','GD-MIGRATE-'+key);
  const expectedMultiplier=entry.tier==='TS'?0.5:0.35;
  dragon.guildStatsVersion=undefined;
  dragon.maxHp=2005;dragon.hp=1002;dragon.attack=143;dragon.defense=504;dragon.speed=81;dragon.crit=10;dragon.powerLevel=0;
  const player={dragons:[dragon],party:[dragon.id],den:[]};
  ensureCollection(player);
  assert.equal(dragon.maxHp,Math.round(base.maxHp*expectedMultiplier),entry.species+' max HP');
  assert.equal(dragon.hp,Math.round(dragon.maxHp*(1002/2005)),entry.species+' current HP ratio');
  assert.equal(dragon.attack,Math.round(base.attack*expectedMultiplier),entry.species+' attack');
  assert.equal(dragon.defense,Math.round(base.defense*expectedMultiplier),entry.species+' defence');
  assert.equal(dragon.speed,Math.round(base.speed*expectedMultiplier),entry.species+' speed');
  assert.equal(dragon.powerLevel,dragon.maxHp+dragon.attack*2+dragon.defense*2+dragon.speed*2+dragon.crit*10+dragon.moves.reduce((sum,move)=>sum+(Number(move.power)||0),0));
  assert.deepEqual(dragon.moves.map(move=>move.power),entry.tier==='TS'?[1400,1700,2000,2400]:[1200,1400,1600,1800]);
  assert.equal(dragon.guildStatsVersion,2);
  ensureCollection(player);
  assert.equal(dragon.maxHp,Math.round(base.maxHp*expectedMultiplier),'migration is idempotent');
 }
});

test('T6 and TS moves overpower Mythical and Colossus move power',()=>{
 const strongestMythicalMove=480;
 const strongestColossusMove=500;
 const baseline=strongestMythicalStats(100,5);
 for(const [key,entry] of Object.entries(GUILD_DRAGONS)){
  const dragon=createGuildDragon(entry.species,'g1','leader','GD-COMBAT-'+key);
  const expected=entry.tier==='TS'?[1400,1700,2000,2400]:[1200,1400,1600,1800];
  assert.deepEqual(dragon.moves.map(move=>move.power),expected);
  assert.ok(dragon.moves.every(move=>move.power>strongestMythicalMove&&move.power>strongestColossusMove),entry.species+' moves must exceed both existing ceilings');
  const defender={hp:50000,maxHp:50000,attack:1000,defense:0,speed:100};
  const topGuildHit=calculateDamage(dragon,defender,dragon.moves[3]).damage;
  const mythicalHit=calculateDamage({...baseline},defender,{power:strongestMythicalMove,accuracy:100,type:'normal'}).damage;
  assert.ok(topGuildHit>mythicalHit,entry.species+' signature move must out-damage a strongest Mythical move');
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
