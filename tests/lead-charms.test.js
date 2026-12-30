import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveDragonStats,hasLeadCharm,leadCharmMultiplier} from '../lib/collection.js';
import {createColossus} from '../lib/colossi.js';

const creature=(id)=>({id,species:id,level:20,hp:100,maxHp:100,attack:100,defense:50,speed:20});

test('player charms boost only the dragon in party position one by 30%',()=>{
 const lead=creature('lead');
 const reserve=creature('reserve');
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id],charms:{powercharm:1}};
 assert.equal(effectiveDragonStats(p,lead).attack,130);
 assert.equal(effectiveDragonStats(p,lead).defense,50);
 assert.equal(effectiveDragonStats(p,reserve).attack,100);
 assert.equal(hasLeadCharm(p,lead,'powercharm'),true);
 assert.equal(hasLeadCharm(p,reserve,'powercharm'),false);
 assert.equal(leadCharmMultiplier(p,lead,'powercharm'),1.3);
 p.charms.guardcharm=1;
 assert.equal(effectiveDragonStats(p,lead).defense,65);
 p.charms.swiftcharm=1;
 assert.equal(effectiveDragonStats(p,lead).speed,26);
});

test('charm effect follows party position one when formation changes',()=>{
 const first=creature('first');
 const second=creature('second');
 const p={dragons:[first,second],party:[first.id,second.id],charms:{powercharm:1}};
 assert.equal(effectiveDragonStats(p,first).attack,130);
 p.party=[second.id,first.id];
 assert.equal(effectiveDragonStats(p,first).attack,100);
 assert.equal(effectiveDragonStats(p,second).attack,130);
});

test('charms stack and boost a Colossal Beast in party position one',()=>{
 const beast=createColossus(0);
 const p={dragons:[beast],party:[beast.id],charms:{powercharm:2,guardcharm:1}};
 assert.equal(effectiveDragonStats(p,beast).attack,Math.round(beast.attack*1.6));
 assert.equal(effectiveDragonStats(p,beast).defense,Math.round(beast.defense*1.3));
 assert.equal(hasLeadCharm(p,beast,'powercharm'),true);
 assert.equal(leadCharmMultiplier(p,beast,'powercharm'),1.6);
});

test('legacy dragon-attached charms move to the rider automatically',()=>{
 const lead=creature('lead');lead.equippedCharm='powercharm';
 const p={dragons:[lead],party:[lead.id]};
 assert.equal(effectiveDragonStats(p,lead).attack,130);
 assert.equal(p.charms.powercharm,1);
 assert.equal(lead.equippedCharm,undefined);
});
