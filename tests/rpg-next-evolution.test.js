import test from 'node:test';
import assert from 'node:assert/strict';
import {breedDragons,hatchEggs,genomeLine,ensureGenome,MUTATIONS,EGG_HATCH_MS,BREED_COST,BREED_MAX_EGGS,eggLine} from '../lib/genetics.js';
import {bondTraitKey,BOND_GAINS,bondValue} from '../lib/bond.js';
import {effectiveDragonStats,partyDragon} from '../lib/collection.js';
import {describeDragon} from '../lib/dragons.js';
import {exploreRegion,explorationState,explorationProgressLine,EXPLORE_COOLDOWN_MS} from '../lib/exploration.js';
import {challengeTerritory,recordTerritoryEvent,expireTerritories,territoryList,guildTerritoryBonus,TERRITORY_SEASON_MS,TERRITORY_GARRISON,TERRITORY_COIN_BONUS,TERRITORY_CHALLENGE_COST} from '../lib/territories.js';
import {recordGuildEvent,coinMultiplierForPlayer,guildCoinMultiplier,guildEventLines} from '../lib/guild-progression.js';
import {attemptSovereignTrial,sovereignLine,SOVEREIGN_BONUS,SOVEREIGN_REWARD_COINS} from '../lib/sovereigns.js';
import {inventoryCount} from '../lib/items.js';

const parent=(id,species,dragonClass,extra={})=>({id,species,dragonClass,level:25,hp:100,maxHp:100,attack:20,defense:10,speed:10,bond:30,...extra});

test('breeding creates eggs with inherited trait and genes, then hatch adds a dragon',()=>{
 const a=parent('a1','Night Fury','Strike'),b=parent('b1','Gronckle','Boulder');
 const p={dragons:[a,b],party:['a1','b1'],den:[],coins:10000};
 assert.ok(genomeLine(a).includes('Genome'));
 const r=breedDragons(p,1,2,1000);
 assert.equal(r.ok,true);
 assert.ok(['Night Fury','Gronckle'].includes(r.species));
 assert.equal(p.coins,10000-BREED_COST);
 assert.equal(p.eggs.length,1);
 assert.ok([bondTraitKey(a),bondTraitKey(b)].includes(r.trait));
 assert.ok(r.mutation===null||Object.hasOwn(MUTATIONS,r.mutation.id));
 for(const gene of ['attack','defense','speed'])assert.ok(Number.isFinite(r.genome[gene]));
 assert.ok(eggLine(p.eggs[0],1000).includes('egg'));
 // Cooldown blocks a second breeding.
 assert.ok(breedDragons(p,1,2,1000).error.includes('rest'));
 // Egg is not ready before its hatch time.
 assert.ok(hatchEggs(p,1000+EGG_HATCH_MS-1).error);
 const hatched=hatchEggs(p,1000+EGG_HATCH_MS);
 assert.equal(hatched.ok,true);
 assert.equal(hatched.hatched.length,1);
 assert.equal(p.eggs.length,0);
 assert.equal(p.dragons.length,3);
 const child=p.dragons.find(d=>d.id===hatched.hatched[0].id);
 assert.equal(child.bred,true);
 assert.equal(child.bondTrait,r.trait);
 assert.deepEqual(child.genome,r.genome);
 assert.equal(child.level,5);
 assert.ok(Array.isArray(child.moves)&&child.moves.length>0);
 assert.equal(partyDragon(p,3)?.id,child.id);
 assert.ok(p.party.includes(child.id)||p.den.includes(child.id));
});

test('breeding rules: level, bond, coins, slots and egg limit',()=>{
 const low=parent('l1','Night Fury','Strike',{level:10}),lowBond=parent('l2','Gronckle','Boulder',{bond:5});
 const p={dragons:[low,lowBond],party:['l1','l2'],den:[],coins:10000};
 assert.ok(breedDragons(p,1,2,1).error.includes('level'));
 low.level=25;
 assert.ok(breedDragons(p,1,2,1).error.includes('bond'));
 lowBond.bond=30;
 assert.ok(breedDragons(p,1,1,1).error.includes('different'));
 const poor={dragons:[low,lowBond],party:['l1','l2'],den:[],coins:100};
 assert.ok(breedDragons(poor,1,2,1).error.includes(String(BREED_COST)));
 const full={dragons:[low,lowBond],party:['l1','l2'],den:[],coins:10000,eggs:Array.from({length:BREED_MAX_EGGS},()=>({hatchAt:999}))};
 assert.ok(breedDragons(full,1,2,1).error.includes('hatch'));
});

test('mutation bonus changes battle stats and sovereign bonus stacks',()=>{
 const dragon={id:'m1',species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:100,defense:100,speed:100,bond:0,mutation:'emberblood'};
 const p={dragons:[dragon],party:['m1'],den:[]};
 assert.equal(effectiveDragonStats(p,dragon).attack,106);
 assert.equal(effectiveDragonStats(p,dragon).defense,100);
 const genome=ensureGenome(dragon);
 assert.ok(genome.attack>=-5&&genome.attack<=5);
 const strong={id:'s1',species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:100,defense:100,speed:100,bond:100,awakened:true,sovereign:true,sovereignTitle:'Ashen Sovereign'};
 const p2={dragons:[strong],party:['s1'],den:[]};
 const plain=effectiveDragonStats(p2,{...strong,sovereign:false}).attack;
 const withSovereign=effectiveDragonStats(p2,strong).attack;
 assert.ok(withSovereign>plain);
 assert.ok(withSovereign/plain>1+SOVEREIGN_BONUS-0.01);
 assert.ok(describeDragon(strong).includes('Sovereign'));
});

test('exploration adds progress, secrets, loot and bond with a cooldown',()=>{
 const dragon=parent('e1','Night Fury','Strike',{bond:0});
 const p={dragons:[dragon],party:['e1'],den:[],coins:0,region:'forest'};
 const db={players:{u:p}};
 let now=100000;
 const first=exploreRegion(db,'u',now);
 assert.equal(first.ok,true);
 assert.ok(first.progress>=6&&first.progress<=11);
 assert.ok(first.regionName.includes('Whispering'));
 assert.ok(exploreRegion(db,'u',now+1000).error.includes('rest'));
 let sawSecret=false,last=first;
 for(let i=0;i<40;i++){
  now+=EXPLORE_COOLDOWN_MS;
  last=exploreRegion(db,'u',now);
  assert.equal(last.ok,true);
  if(last.discovered.length)sawSecret=true;
  if(last.progress>=100)break;
 }
 assert.equal(last.progress,100);
 assert.ok(sawSecret);
 const state=explorationState(p,'forest');
 assert.equal(state.discoveries.length,4);
 assert.equal(state.visits,last.visits);
 assert.equal(bondValue(dragon),state.discoveries.length*BOND_GAINS.explore);
 assert.ok(p.exploreCount>=9);
 assert.equal(p.exploreCount,state.visits);
 assert.ok(p.coins>0);
 assert.ok(explorationProgressLine(p,'forest').includes('Secrets 4/4'));
 assert.equal(territoryList({},0).length,7);
});

test('territory wars cost treasury, earn points from guild events and expire',()=>{
 const g1={id:'g1',name:'Night Watch',leader:'a',members:['a','b'],officers:[],treasury:2000,xp:0,createdAt:1};
 const g2={id:'g2',name:'Dawn Guard',leader:'c',members:['c'],officers:[],treasury:2000,xp:0,createdAt:1};
 const db={players:{a:{whatsappName:'A',coins:0,guildId:'g1'},b:{whatsappName:'B',guildId:'g1'},c:{whatsappName:'C',guildId:'g2'}},guilds:{g1,g2}};
 assert.ok(challengeTerritory(db,'b','forest',1000).error.includes('leader'));
 const war=challengeTerritory(db,'a','forest',1000);
 assert.equal(war.ok,true);
 assert.equal(war.defender,null);
 assert.equal(g1.treasury,2000-TERRITORY_CHALLENGE_COST);
 assert.ok(challengeTerritory(db,'a','ocean',1000).error.includes('already'));
 // Guild events add war points.
 const guildEvent=recordGuildEvent(db,'a','raidWin',1,1005);
 assert.equal(guildEvent.territory.points,5);
 assert.equal(guildEvent.territory.side,'attacker');
 let now=1005,result=null;
 for(let i=0;i<50;i++){
  now+=1000;
  const event=recordTerritoryEvent(db,'a','raidWin',1,now);
  assert.ok(event);
  if(event.resolved){result=event;break;}
 }
 assert.ok(result&&result.resolved);
 assert.equal(result.result.winnerGuildId,'g1');
 assert.equal(result.result.captured,true);
 assert.equal(db.territories.forest.owner,'g1');
 assert.equal(db.territories.forest.garrison,TERRITORY_GARRISON);
 assert.equal(guildTerritoryBonus(db,'g1'),1+TERRITORY_COIN_BONUS);
 assert.ok(guildEventLines({territory:result}).join('\n').includes('captured'));
 assert.ok(coinMultiplierForPlayer(db,db.players.a)>guildCoinMultiplier(g1));
 // g2 challenges the owner, then the owner defends on timeout.
 const now2=200000;
 const challenge=challengeTerritory(db,'c','Whispering Forest',now2);
 assert.equal(challenge.ok,true);
 assert.equal(challenge.defender.id,'g1');
 assert.equal(g2.treasury,2000-TERRITORY_CHALLENGE_COST);
 assert.ok(challengeTerritory(db,'c','Whispering Forest',now2+1).error.includes('already'));
 recordTerritoryEvent(db,'c','pvpWin',1,now2+2);
 recordTerritoryEvent(db,'a','pvpWin',3,now2+3);
 const expired=expireTerritories(db,now2+TERRITORY_SEASON_MS+1);
 assert.equal(expired.length,1);
 assert.equal(expired[0].defended,true);
 assert.equal(expired[0].winnerGuildId,'g1');
 assert.equal(db.territories.forest.owner,'g1');
 assert.equal(db.territories.forest.war,null);
});

test('sovereign trials need an awakened dragon and material, then grant a title',()=>{
 const strong={id:'s1',species:'Night Fury',dragonClass:'Strike',level:100,hp:999999,maxHp:999999,attack:99999,defense:9999,speed:99999,bond:100,awakened:true,awakeningPath:'Inferno Sovereign'};
 const p={whatsappName:'A',dragons:[strong],party:['s1'],den:[],coins:0,inventory:[{id:'volcanicore',quantity:2}],guildId:'g1'};
 const g={id:'g1',name:'Night Watch',leader:'u',members:['u'],officers:[],treasury:0,xp:0,createdAt:1};
 const db={players:{u:p},guilds:{g1:g}};
 const before=effectiveDragonStats(p,strong).attack;
 const r=attemptSovereignTrial(db,'u',1,'ashen',1000);
 assert.equal(r.won,true);
 assert.equal(strong.sovereign,true);
 assert.equal(strong.sovereignTitle,'Ashen Sovereign');
 assert.equal(r.coins,SOVEREIGN_REWARD_COINS);
 assert.ok(r.reputation.some(x=>x.track==='rider'));
 assert.ok(r.guildEvent&&r.guildEvent.xpGain>0);
 assert.equal(inventoryCount(p,'volcanicore'),1);
 const after=effectiveDragonStats(p,strong).attack;
 assert.ok(after>before);
 assert.ok(sovereignLine(strong).includes('Ashen Sovereign'));
 assert.ok(attemptSovereignTrial(db,'u',1,'ashen',1001).error.includes('already'));
 // Trial name lookup accepts the full name.
 const weak={id:'w1',species:'Night Fury',dragonClass:'Strike',level:100,hp:20,maxHp:20,attack:5,defense:1,speed:1,bond:100,awakened:true};
 const p2={dragons:[weak],party:['w1'],den:[],coins:0,inventory:[{id:'volcanicore',quantity:1}]};
 const db2={players:{u2:p2}};
 const loss=attemptSovereignTrial(db2,'u2',1,'Trial of Ash',1000);
 assert.equal(loss.won,false);
 assert.equal(weak.sovereign,undefined);
 assert.equal(weak.hp,1);
 assert.equal(inventoryCount(p2,'volcanicore'),0);
 // Requirement checks.
 const asleep={...weak,id:'n1',awakened:false};
 const p3={dragons:[asleep],party:['n1'],den:[],coins:0,inventory:[{id:'volcanicore',quantity:1}]};
 assert.ok(attemptSovereignTrial({players:{u3:p3}},'u3',1,'ashen',1000).error.includes('awakened'));
 const empty={dragons:[{...strong,id:'s2',sovereign:false}],party:['s2'],den:[],coins:0,inventory:[]};
 assert.ok(attemptSovereignTrial({players:{u4:empty}},'u4',1,'ashen',1000).error.includes('volcanicore'));
});
