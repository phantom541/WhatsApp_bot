import test from 'node:test';
import assert from 'node:assert/strict';
import {canAccessRegionalSpawn,setRegionalVisitorFee,issueRegionalHuntPermit,chargeRegionalVisitorFee,REGIONAL_SPAWN_FEE_MAX} from '../lib/territories.js';
function setup(){
 return {players:{leader:{guildId:'g1',coins:1000},guest:{coins:1000}},guilds:{g1:{id:'g1',name:'Guild One',leader:'leader',treasury:0}},territories:{berk:{id:'berk',owner:'g1',garrison:0}}};
}
test('owned regions block outsiders and permit controlling-guild members',()=>{
 const db=setup();
 assert.equal(canAccessRegionalSpawn(db,'berk','leader').allowed,true);
 assert.equal(canAccessRegionalSpawn(db,'berk','guest').allowed,false);
});
test('leader can issue paid timed hunting permits and visitor spawn fees credit the treasury',()=>{
 const db=setup();
 assert.equal(setRegionalVisitorFee(db,'berk','leader',75).visitorFee,75);
 const permit=issueRegionalHuntPermit(db,'berk','leader','guest',{duration:24,price:100});
 assert.equal(permit.ok,true);assert.equal(db.players.guest.coins,900);assert.equal(db.guilds.g1.treasury,100);
 assert.equal(canAccessRegionalSpawn(db,'berk','guest').allowed,true);
 const paid=chargeRegionalVisitorFee(db,'berk','guest');
 assert.equal(paid.fee,75);assert.equal(db.players.guest.coins,825);assert.equal(db.guilds.g1.treasury,175);
});
test('regional visitor fees have a hard maximum and unclaimed regions remain public',()=>{
 const db=setup();
 assert.match(setRegionalVisitorFee(db,'berk','leader',REGIONAL_SPAWN_FEE_MAX+1).error,/from 0 to/);
 assert.equal(canAccessRegionalSpawn(db,'forest','guest').allowed,true);
});
