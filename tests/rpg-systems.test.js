import test from 'node:test';
import assert from 'node:assert/strict';
import {BOND_MAX,BOND_GAINS,bondValue,bondTier,bondMultiplier,addBond,bondLine,traitBonuses} from '../lib/bond.js';
import {ensureReputation,reputationRank,nextReputationRank,recordReputation,reputationSummary} from '../lib/reputation.js';
import {ARTIFACT_LIMIT,ARTIFACTS,ensureArtifacts,artifactBonuses,equipArtifact,unequipArtifact,grantRandomArtifact,findArtifact} from '../lib/artifacts.js';
import {effectiveDragonStats} from '../lib/collection.js';
import {challenge,accept,pvpMove} from '../lib/pvp.js';
import {world} from '../lib/world-events.js';
import {createStarter} from '../lib/dragons.js';
import {ensureMoves} from '../lib/moves.js';
import {useMove} from '../lib/combat.js';
import {createBattleState} from '../lib/battle-state.js';

test('bond grows from wins, caps at 100 and raises tiers',()=>{
 const dragon={bond:0};
 assert.equal(bondValue(dragon),0);
 assert.equal(bondTier(dragon).name,'Wary');
 assert.equal(bondMultiplier(dragon),1);
 const first=addBond(dragon,BOND_GAINS.wild);
 assert.equal(first.value,BOND_GAINS.wild);
 assert.equal(first.gain,BOND_GAINS.wild);
 assert.equal(first.tierUp,false);
 const tier=addBond(dragon,23);
 assert.equal(dragon.bond,25);
 assert.equal(tier.tierUp,true);
 assert.equal(tier.to,'Trusted');
 assert.equal(bondMultiplier(dragon),1.05);
 addBond(dragon,500);
 assert.equal(dragon.bond,BOND_MAX);
 assert.equal(bondTier(dragon).name,'Soulbound');
 assert.equal(bondMultiplier(dragon),1.2);
 assert.equal(addBond(dragon,5).gain,0);
 assert.ok(bondLine(dragon).includes('100/100'));
 assert.equal(addBond(null,5),null);
 assert.equal(bondValue({bond:-20}),0);
 assert.equal(bondValue({bond:'bad'}),0);
});

test('bond bonus applies to every dragon and stacks with the lead charm',()=>{
 const lead={id:'d1',species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:20,defense:10,speed:20,bond:100};
 const other={id:'d2',species:'Skrill',dragonClass:'Strike',hp:100,maxHp:100,attack:20,defense:10,speed:20,bond:50};
 const p={dragons:[lead,other],party:['d1','d2'],charms:{powercharm:1}};
 const otherBonus=traitBonuses(other),leadBonus=traitBonuses(lead);
 const otherStats=effectiveDragonStats(p,other);
 assert.equal(otherStats.attack,Math.round(20*1.1*(1+(otherBonus.attack||0))*100)/100);
 assert.equal(otherStats.defense,Math.round(10*1.1*(1+(otherBonus.defense||0))*100)/100);
 assert.equal(otherStats.speed,Math.round(20*1.1*(1+(otherBonus.speed||0))*100)/100);
 const leadStats=effectiveDragonStats(p,lead);
 assert.equal(leadStats.attack,Math.round(20*1.2*(1+(leadBonus.attack||0))*1.3*100)/100);
 assert.equal(leadStats.defense,Math.round(10*1.2*(1+(leadBonus.defense||0))*100)/100);
 assert.equal(lead.attack,20);
 assert.equal(lead.bond,100);
});

test('reputation tracks grow from events and report rank changes',()=>{
 const p={};
 const capture=recordReputation(p,'capture');
 assert.deepEqual(p.reputation,{hunter:3,protector:0,rider:0});
 assert.equal(capture[0].track,'hunter');
 assert.equal(capture[0].name,'Hunter');
 assert.equal(capture[0].rank,'Novice');
 const rep=recordReputation(p,'wildWin');
 assert.equal(rep[0].track,'rider');
 assert.equal(rep[0].amount,1);
 assert.equal(recordReputation(p,'unknown-event').length,0);
 assert.equal(recordReputation(null,'capture').length,0);
 p.reputation.hunter=24;
 const up=recordReputation(p,'capture');
 assert.equal(up[0].total,27);
 assert.equal(up[0].rank,'Skilled');
 assert.equal(up[0].rankedUp,true);
 assert.equal(reputationRank(0).name,'Novice');
 assert.equal(reputationRank(25).name,'Skilled');
 assert.equal(reputationRank(75).name,'Expert');
 assert.equal(reputationRank(150).name,'Master');
 assert.equal(reputationRank(300).name,'Legend');
 assert.equal(nextReputationRank(20).name,'Skilled');
 assert.equal(nextReputationRank(20).remaining,5);
 assert.equal(nextReputationRank(400),null);
 const cleaned=ensureReputation({reputation:{hunter:-5,protector:'x',rider:7}});
 assert.deepEqual(cleaned,{hunter:0,protector:0,rider:7});
 const summary=reputationSummary({reputation:{hunter:30,protector:1,rider:2}});
 assert.equal(summary.length,3);
 assert.ok(summary[0].includes('Skilled'));
});

test('artifacts grant once, equip up to three and change effective stats',()=>{
 const p={dragons:[{id:'d',species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:100,defense:100,speed:100}],party:['d']};
 const first=grantRandomArtifact(p,{random:()=>0});
 assert.equal(first.artifact.id,'dragonfang');
 assert.equal(first.equipped,true);
 assert.equal(grantRandomArtifact(p,{chance:0}),null);
 for(let i=0;i<5;i++)grantRandomArtifact(p,{random:()=>0});
 const state=ensureArtifacts(p);
 assert.equal(state.owned.length,6);
 assert.equal(state.equipped.length,ARTIFACT_LIMIT);
 assert.equal(grantRandomArtifact(p,{random:()=>0}),null);
 const notEquipped=state.owned.find(id=>!state.equipped.includes(id));
 assert.ok(equipArtifact(p,notEquipped).error);
 assert.ok(unequipArtifact(p,state.equipped[0]).artifact);
 assert.equal(ensureArtifacts(p).equipped.length,2);
 assert.ok(equipArtifact(p,notEquipped).artifact);
 assert.ok(unequipArtifact(p,notEquipped).artifact);
 // Owned but unequipped artifacts give no bonus.
 p.artifacts={owned:['dragonfang','furycore'],equipped:['dragonfang','furycore']};
 const bonuses=artifactBonuses(p);
 assert.equal(bonuses.attack,0.08);
 assert.equal(bonuses.defense,0.03);
 const stats=effectiveDragonStats(p,p.dragons[0]);
 assert.equal(stats.attack,108);
 assert.equal(stats.defense,103);
 assert.equal(stats.speed,100);
 p.artifacts.equipped=[];
 assert.equal(artifactBonuses(p).attack,0);
 assert.equal(findArtifact('Dragon Fang').id,'dragonfang');
 assert.equal(findArtifact('fury').id,'furycore');
 assert.equal(findArtifact('nope'),null);
 assert.ok(equipArtifact(p,'missing').error);
 assert.ok(unequipArtifact(p,'dragonfang').error);
});

test('wild victory grows bond and Rider and Protector reputation',()=>{
 const dragon=createStarter('Night Terror');
 ensureMoves(dragon);
 dragon.level=10;dragon.attack=99999;dragon.speed=99999;dragon.hp=200;dragon.maxHp=200;
 const p={dragons:[dragon],party:[dragon.id],coins:0,bank:0};
 p.activeEncounter={id:'wild-1',species:'Gronckle',dragonClass:'Boulder',level:1,hp:1,maxHp:10,attack:1,defense:1,speed:1,rarity:'Common'};
 p.activeBattle=createBattleState({kind:'wild',encounterId:'wild-1'});
 let result;
 for(let i=0;i<10&&!result?.won;i++)result=useMove(p,1);
 assert.equal(result.won,true);
 assert.equal(dragon.bond,BOND_GAINS.wild);
 assert.equal(result.bond.gain,BOND_GAINS.wild);
 assert.equal(p.reputation.rider,1);
 assert.ok(p.reputation.protector>=1);
 assert.ok(result.reputation.some(change=>change.track==='rider'));
});

test('PvP win raises the winner bond and Rider reputation',()=>{
 const make=id=>({id,species:'Night Fury',dragonClass:'Strike',hp:100,maxHp:100,attack:9999,defense:10,speed:30,level:10});
 const a1=make('a1'),b1=make('b1');
 const db={players:{
  a:{dragons:[a1],party:['a1'],coins:0,bank:0},
  b:{dragons:[b1],party:['b1'],coins:0,bank:0}
 }};
 challenge(db,'g@g.us','a','b',1000);
 assert.equal(accept(db,'g@g.us','b',1001).ok,true);
 let result;
 for(let i=0;i<40;i++){
  const battle=world(db).battles['g@g.us'];
  if(!battle)break;
  result=pvpMove(db,'g@g.us',battle.turn,(i%4)+1,1003+i);
  if(result.finished)break;
 }
 assert.ok(result?.finished);
 const winnerId=result.winner,winner=db.players[winnerId];
 assert.equal(winner.dragons[0].bond,BOND_GAINS.pvp);
 assert.equal(result.bond.gain,BOND_GAINS.pvp);
 assert.equal(winner.reputation.rider,2);
 assert.equal(result.reputation[0].track,'rider');
 assert.equal(result.reputation[0].amount,2);
});
