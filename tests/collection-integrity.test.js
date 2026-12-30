import test from 'node:test';
import assert from 'node:assert/strict';
import {addDragon,ensureCollection,partyDragon,activeDragon,hasHealthyPartyMember,PARTY_LIMIT} from '../lib/collection.js';
import {createColossus,awardColossus} from '../lib/colossi.js';

const creature=(id,species='Night Fury')=>({id,species,level:5,hp:50,maxHp:50,attack:10,defense:10,speed:10});

test('addDragon assigns each new creature to exactly one roster',()=>{
 const player={dragons:[],party:[],den:[]};
 assert.equal(addDragon(player,creature('a')),'party');
 assert.deepEqual(player.party,['a']);
 assert.deepEqual(player.den,[]);
 assert.equal(player.dragons.length,1);
});

test('addDragon sends overflow creatures to the den without exceeding party limit',()=>{
 const player={dragons:[],party:[],den:[]};
 for(let i=0;i<PARTY_LIMIT+2;i++)addDragon(player,creature('d'+i));
 assert.equal(player.party.length,PARTY_LIMIT);
 assert.deepEqual(player.den,['d6','d7']);
 assert.equal(player.dragons.length,PARTY_LIMIT+2);
});

test('addDragon rejects duplicate IDs without adding a second ownership record',()=>{
 const first=creature('same');
 const player={dragons:[first],party:['same'],den:[]};
 assert.throws(()=>addDragon(player,creature('same','Gronckle')),/Duplicate creature ID/);
 assert.equal(player.dragons.length,1);
 assert.deepEqual(player.party,['same']);
 assert.deepEqual(player.den,[]);
});

test('addDragon rejects malformed creatures before mutating collection',()=>{
 const player={dragons:[],party:[],den:[]};
 assert.throws(()=>addDragon(player,{id:'missing-species'}),/ID and species/);
 assert.throws(()=>addDragon(player,{species:'Missing ID'}),/ID and species/);
 assert.deepEqual(player.dragons,[]);
 assert.deepEqual(player.party,[]);
 assert.deepEqual(player.den,[]);
});

test('Colossus awards use the same validated collection insertion path',()=>{
 const player={dragons:[],party:[],den:[]};
 const beast=createColossus(0);
 assert.equal(awardColossus(player,beast),'party');
 assert.equal(player.dragons.length,1);
 assert.equal(player.party[0],player.dragons[0].id);
 assert.equal(player.dragons[0].isColossus,true);
 assert.equal(player.dragons[0].hp,player.dragons[0].maxHp);
});

test('collection normalization removes stale and duplicate roster references',()=>{
 const player={dragons:[creature('a'),creature('b')],party:['a','a','missing'],den:['a','b','b']};
 ensureCollection(player);
 assert.deepEqual(player.party,['a']);
 assert.deepEqual(player.den,['b']);
});


test('collection normalization tolerates malformed legacy creature entries',()=>{
 const player={dragons:[null,'broken',creature('valid')],party:undefined,den:undefined};
 assert.doesNotThrow(()=>ensureCollection(player));
 assert.deepEqual(player.party,['valid']);
 assert.deepEqual(player.den,[]);
 assert.equal(player.dragons.length,3);
});


test('party and active-creature lookups skip malformed legacy entries',()=>{
 const valid=creature('valid');
 const player={dragons:[null,'broken',valid],party:['valid'],den:[],activeDragonId:'valid'};
 assert.equal(partyDragon(player,1),valid);
 assert.equal(activeDragon(player),valid);
});


test('healthy-party checks ignore malformed legacy entries',()=>{
 const player={dragons:[null,'broken',creature('valid')],party:['valid'],den:[]};
 assert.equal(hasHealthyPartyMember(player),true);
});
