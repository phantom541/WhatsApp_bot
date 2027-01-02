import test from 'node:test';
import assert from 'node:assert/strict';
import {BOND_MAX,BOND_TRAITS,bondTrait,bondTraitKey,traitBonuses,ensureBondTrait,bondSkillFor,canAwaken,awakenDragon,bondTraitLine,bondSkillLine,awakeningLine,AWAKENED_SKILL_POWER,BOND_SKILL_POWER} from '../lib/bond.js';
import {effectiveDragonStats} from '../lib/collection.js';
import {createStarter} from '../lib/dragons.js';
import {ensureMoves} from '../lib/moves.js';
import {useMove} from '../lib/combat.js';
import {createBattleState} from '../lib/battle-state.js';
import {ensureGuild,guildLevel,guildCoinMultiplier,guildPerks,recordGuildEvent,donateToGuild,fundGuildProject,guildProgressLines,coinMultiplierForPlayer,GUILD_MAX_LEVEL,GUILD_PROJECT_COST,GUILD_WEEKLY_MISSION_REWARD} from '../lib/guild-progression.js';
import {RAID_BOSSES,RAID_MAX_RIDERS,RAID_LOBBY_MS,findRaidBoss,raidStart,raidJoin,raidBegin,raidAttack,raidLeave,raidStatus,raidProfile,isRaidParticipant} from '../lib/raids.js';
import {world,expireWorld} from '../lib/world-events.js';
import {bondSkillFor as skillOf} from '../lib/bond.js';

const strongDragon=(id='d1')=>{
 const d={id,species:'Night Fury',dragonClass:'Strike',level:100,hp:999999,maxHp:999999,attack:99999,defense:9999,speed:99999,bond:100};
 return d;
};

test('bond traits are deterministic, unlock at Trusted and affect stats',()=>{
 const a={id:'x1',species:'Night Fury',dragonClass:'Strike'};
 const b={id:'x2',species:'Night Fury',dragonClass:'Strike'};
 assert.equal(bondTraitKey(a),bondTraitKey(a));
 assert.ok(Object.hasOwn(BOND_TRAITS,bondTraitKey(a)));
 assert.equal(ensureBondTrait({species:'Skrill',id:'s1'}),bondTraitKey({species:'Skrill',id:'s1'}));
 const dragon={id:'t1',species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:100,defense:100,speed:100,bond:0};
 ensureBondTrait(dragon);
 assert.deepEqual(traitBonuses(dragon),{});
 const p={dragons:[dragon],party:['t1']};
 assert.equal(effectiveDragonStats(p,dragon).attack,100);
 dragon.bond=25;
 const trait=bondTrait(dragon);
 const bonuses=traitBonuses(dragon);
 assert.deepEqual(bonuses,trait.bonuses);
 const stats=effectiveDragonStats(p,dragon);
 for(const stat of ['attack','defense','speed']){
  const expected=Math.round(100*1.05*(1+(bonuses[stat]||0))*100)/100;
  assert.equal(stats[stat],expected);
 }
 assert.ok(bondTraitLine(dragon).includes(trait.name));
 assert.ok(bondTraitLine({id:'z',species:'Skrill'}).includes('unlocks at bond 25'));
});

test('bond skill unlocks at Soulbound and Awakening needs level 100',()=>{
 const d=strongDragon('skill1');
 d.bond=99;
 assert.equal(bondSkillFor(d),null);
 assert.ok(bondSkillLine(d).includes('locked'));
 d.bond=BOND_MAX;
 const skill=bondSkillFor(d);
 assert.ok(skill);
 assert.equal(skill.power,BOND_SKILL_POWER);
 assert.equal(skill.accuracy,100);
 assert.ok(skill.name.length>0);
 d.level=99;
 assert.ok(canAwaken(d).error);
 d.level=100;d.bond=50;
 assert.ok(canAwaken(d).error);
 d.bond=BOND_MAX;
 assert.equal(canAwaken(d).ok,true);
 const result=awakenDragon(d);
 assert.equal(d.awakened,true);
 assert.equal(d.awakeningPath,result.path);
 assert.equal(bondSkillFor(d).power,AWAKENED_SKILL_POWER);
 assert.ok(awakeningLine(d).includes(result.path));
 assert.ok(canAwaken(d).error);
 const p={dragons:[d],party:[d.id]};
 const stats=effectiveDragonStats(p,d);
 assert.ok(stats.attack>99999);
});

test('wild battle Bond Skill works once per encounter without PP',()=>{
 const dragon=strongDragon('wildskill');
 ensureMoves(dragon);
 const p={dragons:[dragon],party:[dragon.id],coins:0,bank:0};
 const db={players:{p}};
 p.activeEncounter={id:'wild-skill',species:'Gronckle',dragonClass:'Boulder',level:5,hp:999999,maxHp:999999,attack:1,defense:1,speed:1,rarity:'Common'};
 p.activeBattle=createBattleState({kind:'wild',encounterId:'wild-skill'});
 const first=useMove(p,1,db,true);
 assert.equal(first.error,undefined);
 assert.ok(first.bondSkill);
 const second=useMove(p,1,db,true);
 assert.ok(second.error.includes('already used'));
 const lockedDragon=strongDragon('locked');lockedDragon.bond=0;
 const p2={dragons:[lockedDragon],party:[lockedDragon.id],coins:0,bank:0};
 p2.activeEncounter={id:'wild-locked',species:'Gronckle',level:5,hp:999999,maxHp:999999,attack:1,defense:1,speed:1};
 p2.activeBattle=createBattleState({kind:'wild',encounterId:'wild-locked'});
 assert.ok(useMove(p2,1,null,true).error.includes('locked'));
});

test('guild XP levels, perks, missions, treasury and projects',()=>{
 const guild={id:'g1',name:'Night Watch',leader:'a',members:['a','b'],officers:[],createdAt:1};
 ensureGuild(guild,0);
 assert.equal(guild.level,1);
 assert.equal(guild.treasury,0);
 assert.equal(guild.mission.progress,0);
 assert.equal(guildLevel(0),1);
 assert.equal(guildLevel(200),2);
 assert.equal(guildLevel(15000),GUILD_MAX_LEVEL);
 assert.equal(guildLevel(999999),GUILD_MAX_LEVEL);
 assert.equal(guildCoinMultiplier(guild),1);
 const db={players:{a:{whatsappName:'A',coins:5000,guildId:'g1'},b:{whatsappName:'B',coins:0,guildId:'g1'}},guilds:{g1:guild}};
 assert.equal(coinMultiplierForPlayer(db,db.players.a),1);
 const event=recordGuildEvent(db,'a','pvpWin',1,10);
 assert.ok(event);
 assert.equal(guild.xp,15);
 assert.equal(event.leveledUp,false);
 recordGuildEvent(db,'a','raidWin',40,10);
 assert.ok(guild.level>1&&guild.level<=GUILD_MAX_LEVEL);
 assert.equal(guildCoinMultiplier(guild)>1,true);
 assert.ok(guildPerks(guild.level).length>0);
 const beforeTreasury=guild.treasury;
 const donate=donateToGuild(db,'a',2000);
 assert.equal(donate.treasury,beforeTreasury+2000);
 assert.equal(db.players.a.coins,3000);
 assert.ok(donateToGuild(db,'a',99999).error);
 assert.ok(donateToGuild(db,'a',-5).error);
 const before=guild.xp;
 const project=fundGuildProject(db,'a');
 assert.equal(project.error,undefined);
 assert.equal(guild.treasury,beforeTreasury+2000-GUILD_PROJECT_COST);
 assert.equal(guild.xp,before+100);
 // Weekly mission progress and completion.
 const g2={id:'g2',name:'Test',leader:'a',members:['a'],officers:[]};
 ensureGuild(g2,0);
 g2.mission={week:Math.floor(Date.now()/604800000),id:'pvp',label:'Win 10 PvP duels together',event:'pvpWin',target:10,progress:9,completed:false,completedAt:null};
 const db2={players:{a:{coins:0,guildId:'g2'}},guilds:{g2}};
 const completed=recordGuildEvent(db2,'a','pvpWin',1,10);
 assert.equal(completed.missionCompleted,true);
 assert.equal(g2.treasury,GUILD_WEEKLY_MISSION_REWARD);
 assert.ok(guildProgressLines(g2).join('\n').includes('Guild level'));
});

test('raid lobby, turns, phases and damage-share rewards',()=>{
 const group='raid@g.us';
 const a=strongDragon('a1'),b=strongDragon('b1');
 const g={id:'g1',name:'Night Watch',leader:'a',members:['a','b'],officers:[]};
 const db={players:{a:{whatsappName:'A',coins:0,bank:0,dragons:[a],party:['a1'],guildId:'g1'},b:{whatsappName:'B',coins:0,bank:0,dragons:[b],party:['b1'],guildId:'g1'}},guilds:{g1:g},worldEvents:{spawns:{},battles:{}}};
 ensureGuild(g,0);
 assert.ok(findRaidBoss('ashen').id==='ashentitan');
 assert.ok(findRaidBoss('The World Eater').id==='worldeater');
 const started=raidStart(db,group,'a','ashentitan',1000);
 assert.equal(started.ok,true);
 assert.equal(world(db).battles[group].kind,'raid');
 assert.equal(isRaidParticipant(world(db).battles[group],'a'),false,'lobby participants may still prepare');
 assert.equal(isRaidParticipant(world(db).battles[group],'b'),false);
 assert.equal(raidStatus(db,group).state,'lobby');
 assert.ok(raidStart(db,group,'a','ashentitan',1000).error);
 const joined=raidJoin(db,group,'b',1001);
 assert.equal(joined.count,2);
 assert.equal(isRaidParticipant(world(db).battles[group],'b'),false);
 assert.equal(isRaidParticipant(world(db).battles[group],'c'),false);
 assert.ok(raidJoin(db,group,'b',1001).error);
 assert.ok(raidJoin(db,group,'c',1001).error);
 const began=raidBegin(db,group,'a',1002);
 assert.equal(began.ok,true);
 assert.equal(isRaidParticipant(world(db).battles[group],'a'),true);
 assert.equal(isRaidParticipant(world(db).battles[group],'b'),true);
 assert.ok(raidAttack(db,group,'b','1',1003).error.includes('not your turn'));
 let result=null,guard=0;
 while(guard++<60){
  const turn=raidStatus(db,group)?.turn;
  if(!turn)break;
  const useBond=turn==='a'&&guard===1;
  result=raidAttack(db,group,turn,useBond?'bond':'1',1004+guard);
  if(result.won)break;
  assert.equal(result.error,undefined);
  assert.ok(result.hp>=0);
  assert.ok(result.damage>=0);
 }
 assert.equal(result?.won,true);
 assert.equal(result.bossId,'ashentitan');
 assert.equal(result.rewards.length,2);
 const rewardA=result.rewards.find(r=>r.id==='a');
 assert.ok(rewardA.coins>0);
 assert.ok(rewardA.bond&&typeof rewardA.bond==="object");
 assert.ok(rewardA.reputation.some(x=>x.track==='hunter'));
 assert.equal(db.players.a.raidWins,1);
 assert.equal(raidProfile(db,'a').wins,1);
 assert.equal(world(db).battles[group],undefined);
 assert.ok(g.xp>0);
 assert.ok(g.mission.progress>=1);
});

test('raid lobby expiry, full lobby limit and leaving',()=>{
 const group='raid2@g.us';
 const make=(j)=>strongDragon(j);
 const players={};
 for(const j of ['p1','p2','p3','p4','p5','p6'])players[j]={dragons:[make(j+'d')],party:[j+'d'],coins:0,bank:0};
 const db={players,worldEvents:{spawns:{},battles:{}}};
 assert.equal(raidStart(db,group,'p1','hollowking',1000).ok,true);
 for(const j of ['p2','p3','p4','p5'])assert.equal(raidJoin(db,group,j,1001).count>=2,true);
 assert.ok(raidJoin(db,group,'p6',1001).error.includes(String(RAID_MAX_RIDERS)));
 assert.equal(world(db).battles[group].order.length,RAID_MAX_RIDERS);
 const left=raidLeave(db,group,'p5',1002);
 assert.equal(left.count,4);
 const events=expireWorld(db,1000+RAID_LOBBY_MS+1);
 assert.ok(events.some(e=>e.text.includes('Raid lobby closed')));
 assert.equal(world(db).battles[group],undefined);
});
