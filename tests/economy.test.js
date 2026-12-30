import test from 'node:test';
import assert from 'node:assert/strict';
import {MART_PAGES,CHARMS,MIN_MART_PRICE} from '../lib/catalog.js';
import {DRAGON_SPAWN_FEE,checkDragonSpawnFunds,chargeDragonSpawn} from '../lib/spawn-fee.js';
import {PRIMARY_CREATOR_NUMBER} from '../lib/roles.js';
import {creditCreatorRevenue,collectPendingCreatorRevenue,transferCurrency,creditCurrency} from '../lib/economy.js';

test('Mart prices are divided by ten and charms cost at least three million',()=>{
 for(const page of MART_PAGES)for(const item of page.items)assert.ok(item.price>=MIN_MART_PRICE,item.id);
 for(const charm of Object.values(CHARMS))assert.ok(charm.price>=10_000,charm.id);
 assert.equal(MIN_MART_PRICE,10_000);
 assert.equal(Math.min(...MART_PAGES.flatMap(page=>page.items.map(item=>item.price))),10_000);
 assert.equal(CHARMS.powercharm.price,3_000_000);
 assert.equal(CHARMS.wisdomcharm.price,3_750_000);
 for(const charm of Object.values(CHARMS))assert.ok(charm.price>=3_000_000,charm.id);
});

test('dragon spawning fee is 50,000 Berries',()=>{
 assert.equal(DRAGON_SPAWN_FEE,50_000);
 assert.match(checkDragonSpawnFunds({coins:49_999}).error,/50,000/);
 const player={coins:50_000,bank:9_000_000};
 assert.deepEqual(chargeDragonSpawn(player),{balance:0});
 assert.equal(player.coins,0);
 assert.equal(player.bank,9_000_000);
});

test('purchase revenue is credited to the primary creator account',()=>{
 const creator={phoneNumber:PRIMARY_CREATOR_NUMBER,coins:125};
 const db={players:{'creator@lid':creator}};
 assert.deepEqual(creditCreatorRevenue(db,300_000,'purchase:powercharm'),{pending:false,balance:300_125});
 assert.equal(creator.coins,300_125);
});

test('creator revenue is held until the primary creator registers',()=>{
 const db={players:{}};
 assert.deepEqual(creditCreatorRevenue(db,100_000,'dragon-spawn'),{pending:true,balance:100_000});
 const creator={coins:100};
 const collected=collectPendingCreatorRevenue(db,PRIMARY_CREATOR_NUMBER,creator);
 assert.equal(collected,100_000);
 assert.equal(creator.coins,100_100);
 assert.equal(db.creatorRevenuePending,0);
});


test('pouch and bank transfers are atomic and preserve total currency',()=>{
 const player={coins:1250,bank:9000};
 const before=player.coins+player.bank;
 assert.deepEqual(transferCurrency(player,'coins','bank',250),{fromBalance:1000,toBalance:9250});
 assert.equal(player.coins+player.bank,before);
 assert.deepEqual(transferCurrency(player,'bank','coins',500),{fromBalance:8750,toBalance:1500});
 assert.equal(player.coins+player.bank,before);
});

test('currency transfers reject invalid amounts and unsafe balances without mutation',()=>{
 const player={coins:100,bank:50};
 assert.ok(transferCurrency(player,'coins','bank',0).error);
 assert.ok(transferCurrency(player,'coins','bank',Number.MAX_SAFE_INTEGER+1).error);
 assert.ok(transferCurrency(player,'coins','bank',101).error);
 assert.deepEqual(player,{coins:100,bank:50});
 const unsafe={coins:Number.MAX_SAFE_INTEGER+1,bank:0};
 assert.ok(transferCurrency(unsafe,'coins','bank',1).error);
 assert.equal(unsafe.bank,0);
});

test('currency transfers prevent destination overflow',()=>{
 const player={coins:1,bank:Number.MAX_SAFE_INTEGER};
 assert.match(transferCurrency(player,'coins','bank',1).error,/maximum safe limit/);
 assert.deepEqual(player,{coins:1,bank:Number.MAX_SAFE_INTEGER});
});


test('currency credits reject invalid balances and prevent overflow',()=>{
 const player={coins:100};
 assert.deepEqual(creditCurrency(player,25),{balance:125});
 assert.deepEqual(creditCurrency(player,0),{error:'Invalid currency credit.'});
 assert.deepEqual(player,{coins:125});
 const unsafe={coins:Number.MAX_SAFE_INTEGER+1};
 assert.match(creditCurrency(unsafe,1).error,/balance data is invalid/);
 assert.equal(unsafe.coins,Number.MAX_SAFE_INTEGER+1);
 const full={coins:Number.MAX_SAFE_INTEGER};
 assert.match(creditCurrency(full,1).error,/maximum safe limit/);
 assert.equal(full.coins,Number.MAX_SAFE_INTEGER);
});

test('creator revenue rejects invalid pending balances without overwriting them',()=>{
 const db={players:{},creatorRevenuePending:Number.MAX_SAFE_INTEGER};
 assert.throws(()=>creditCreatorRevenue(db,1),/Pending creator revenue/);
 assert.equal(db.creatorRevenuePending,Number.MAX_SAFE_INTEGER);
});
