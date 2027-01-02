import test from 'node:test';
import assert from 'node:assert/strict';
import {setTerritoryUpgrade,territoryUpgradeLevel,territoryUpgradeSummary,challengeTerritory,recordTerritoryEvent,TERRITORY_UPGRADES,chargeRegionalVisitorFee,setRegionalVisitorFee,issueRegionalHuntPermit} from '../lib/territories.js';

function setup(){
 return {players:{leader:{guildId:'g1',coins:0},attacker:{guildId:'g2',coins:0},guest:{coins:1000}},guilds:{
  g1:{id:'g1',name:'Defenders',leader:'leader',members:['leader'],treasury:500000},
  g2:{id:'g2',name:'Attackers',leader:'attacker',members:['attacker'],treasury:500000}
 },territories:{berk:{id:'berk',owner:'g1',garrison:100,upgrades:{}}}};
}
test('all five territory upgrades have three purchasable levels',()=>{
 assert.equal(Object.keys(TERRITORY_UPGRADES).length,5);
 for(const upgrade of Object.values(TERRITORY_UPGRADES))assert.equal(upgrade.costs.length,3);
});
test('territory upgrades require the controlling guild leader and use guild treasury',()=>{
 const db=setup();
 assert.match(setTerritoryUpgrade(db,'attacker','berk','huntingGrounds').error,/controlling this region/);
 const bought=setTerritoryUpgrade(db,'leader','berk','huntingGrounds');
 assert.equal(bought.level,1);assert.equal(territoryUpgradeLevel(db,'g1','berk','huntingGrounds'),1);
 assert.equal(db.guilds.g1.treasury,480000);
 assert.equal(territoryUpgradeSummary(db,'berk').find(item=>item.key==='huntingGrounds').level,1);
});
test('Watchtower raises the actual capture threshold and preserves it through war updates',()=>{
 const db=setup();
 assert.equal(setTerritoryUpgrade(db,'leader','berk','watchtower').level,1);
 assert.equal(setTerritoryUpgrade(db,'leader','berk','watchtower').level,2);
 const war=challengeTerritory(db,'attacker','berk',1000);assert.equal(war.ok,true);
 for(let i=0;i<100;i++)recordTerritoryEvent(db,'attacker','pvpWin',1,1001+i);
 assert.equal(db.territories.berk.war.attackerPoints,200);
 assert.equal(db.territories.berk.owner,'g1');
 for(let i=0;i<25;i++)recordTerritoryEvent(db,'attacker','pvpWin',1,1200+i);
 assert.equal(db.territories.berk.owner,'g2');
});
test('Trade Outpost increases guild treasury revenue without increasing the visitor price',()=>{
 const db=setup();
 setRegionalVisitorFee(db,'leader','berk',100);
 setTerritoryUpgrade(db,'leader','berk','tradeOutpost');
 setTerritoryUpgrade(db,'leader','berk','tradeOutpost');
 issueRegionalHuntPermit(db,'berk','leader','guest',{duration:24,price:0});
 const before=db.guilds.g1.treasury;
 const result=chargeRegionalVisitorFee(db,'berk','guest');
 assert.equal(result.fee,100);
 assert.equal(result.treasuryBonus,10);
 assert.equal(db.players.guest.coins,900);
 assert.equal(db.guilds.g1.treasury,before+110);
});
