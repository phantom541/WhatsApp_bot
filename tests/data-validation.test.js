import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDatabaseShape,assertValidDatabase} from '../lib/data-validation.js';

test('validates the supported database and player collection shapes',()=>{
 const db={players:{'rider@lid':{dragons:[],party:[],cooldowns:{hunt:1234}}},worldEvents:{spawns:{},battles:{},knownGroups:{}}};
 assert.deepEqual(validateDatabaseShape(db),[]);
 assert.equal(assertValidDatabase(db),db);
});

test('reports malformed root, player, and collection structures',()=>{
 const errors=validateDatabaseShape({players:{broken:null,wrong:{dragons:{},party:'one'}}});
 assert.ok(errors.includes('players.broken must be an object'));
 assert.ok(errors.includes('players.wrong.dragons must be an array'));
 assert.ok(errors.includes('players.wrong.party must be an array'));
});

test('rejects invalid persisted cooldown deadlines',()=>{
 const errors=validateDatabaseShape({players:{rider:{cooldowns:{good:100,bad:NaN,negative:-1,string:'100'}}}});
 assert.equal(errors.length,3);
 assert.ok(errors.every(value=>value.includes('cooldowns.')));
});

test('rejects malformed world-event maps',()=>{
 assert.deepEqual(validateDatabaseShape({players:{},worldEvents:{battles:[]}}),['worldEvents.battles must be an object']);
});

test('rejects malformed spawn and battle entries',()=>{
 const errors=validateDatabaseShape({players:{},worldEvents:{spawns:{g:null},battles:{g:{kind:'wild',lastActionAt:Infinity}}}});
 assert.ok(errors.includes('worldEvents.spawns.g must be an object'));
 assert.ok(errors.includes('worldEvents.battles.g.player must be a non-empty string'));
 assert.ok(errors.includes('worldEvents.battles.g.lastActionAt must be a non-negative finite timestamp'));
});

test('assertValidDatabase throws a typed validation error',()=>{
 assert.throws(()=>assertValidDatabase({players:[]}),error=>error.code==='ERR_DATABASE_VALIDATION'&&error.validationErrors.length===1);
});
