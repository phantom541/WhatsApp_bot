import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveDragonStats,hasLeadCharm} from '../lib/collection.js';

const creature=(id,charm=null)=>({id,species:id,level:20,hp:100,maxHp:100,attack:100,defense:50,speed:20,equippedCharm:charm});

test('Power, Guard and Swift charms improve only the dragon in party position one',()=>{
 const lead=creature('lead','powercharm');
 const reserve=creature('reserve','guardcharm');
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id]};
 assert.equal(effectiveDragonStats(p,lead).attack,110);
 assert.equal(effectiveDragonStats(p,lead).defense,50);
 assert.equal(effectiveDragonStats(p,reserve).defense,50);
 assert.equal(hasLeadCharm(p,lead,'powercharm'),true);
 assert.equal(hasLeadCharm(p,reserve,'guardcharm'),false);
 lead.equippedCharm='guardcharm';
 assert.equal(effectiveDragonStats(p,lead).defense,55);
 lead.equippedCharm='swiftcharm';
 assert.equal(effectiveDragonStats(p,lead).speed,22);
});

test('lead charm effect follows party position one when formation changes',()=>{
 const first=creature('first','powercharm');
 const second=creature('second','powercharm');
 const p={dragons:[first,second],party:[first.id,second.id]};
 assert.equal(effectiveDragonStats(p,first).attack,110);
 p.party=[second.id,first.id];
 assert.equal(effectiveDragonStats(p,first).attack,100);
 assert.equal(effectiveDragonStats(p,second).attack,110);
});
