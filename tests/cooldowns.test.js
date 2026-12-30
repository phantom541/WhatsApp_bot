import test from 'node:test';
import assert from 'node:assert/strict';
import {cooldownRemaining,setCooldown,consumeCooldown,clearCooldown,clearAllCooldowns,consumeCooldownStore} from '../lib/cooldowns.js';

test('player cooldown deadlines persist and report remaining time',()=>{
 const p={lastHuntAt:1000};
 assert.equal(cooldownRemaining(p,'hunt',60000,2000,'lastHuntAt'),59000);
 setCooldown(p,'hunt',60000,2000,'lastHuntAt');
 assert.equal(p.cooldowns.hunt,62000);
 assert.equal(cooldownRemaining(p,'hunt',60000,12000,'lastHuntAt'),50000);
});
test('consume allows one use and blocks repeats until expiry',()=>{
 const p={};
 assert.equal(consumeCooldown(p,'heal',160000,500).allowed,true);
 const blocked=consumeCooldown(p,'heal',160000,1000);
 assert.equal(blocked.allowed,false);
 assert.equal(blocked.remaining,159500);
 assert.equal(consumeCooldown(p,'heal',160000,160500).allowed,true);
});
test('clear one or all cooldowns resets persisted and legacy values',()=>{
 const p={cooldowns:{hunt:9000,heal:8000},lastHuntAt:1000,lastPartyHealAt:2000};
 clearCooldown(p,'hunt','lastHuntAt');
 assert.equal(p.cooldowns.hunt,undefined);
 assert.equal(p.lastHuntAt,0);
 clearAllCooldowns(p,['lastPartyHealAt']);
 assert.deepEqual(p.cooldowns,{});
 assert.equal(p.lastPartyHealAt,0);
});
test('shared store cooldown blocks repeated staff commands',()=>{
 const store=new Map();
 assert.equal(consumeCooldownStore(store,'user',10000,100).allowed,true);
 const blocked=consumeCooldownStore(store,'user',10000,200);
 assert.equal(blocked.allowed,false);
 assert.equal(blocked.remaining,9900);
});
