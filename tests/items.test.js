import test from 'node:test';
import assert from 'node:assert/strict';
import {inventoryCount,consumeItem,giveItem,canGiveItem} from '../lib/items.js';

test('inventory counts legacy strings and object stacks safely',()=>{
 const player={inventory:['Potion','super potion',{id:'potion',quantity:3},{name:'Guard Tonic',quantity:2}]};
 assert.equal(inventoryCount(player,'potion'),4);
 assert.equal(inventoryCount(player,'superpotion'),1);
 assert.equal(inventoryCount(player,'guardtonic'),2);
 assert.equal(inventoryCount(player,''),0);
});

test('item consumption decrements stacks and removes exhausted entries',()=>{
 const player={inventory:[{id:'potion',quantity:2},'potion']};
 assert.equal(consumeItem(player,'POTION'),true);
 assert.deepEqual(player.inventory,[{id:'potion',quantity:1},'potion']);
 assert.equal(consumeItem(player,'potion'),true);
 assert.deepEqual(player.inventory,['potion']);
 assert.equal(consumeItem(player,'potion'),true);
 assert.deepEqual(player.inventory,[]);
 assert.equal(consumeItem(player,'potion'),false);
});

test('item grants reject invalid quantities without partial mutation',()=>{
 const player={inventory:['potion']};
 for(const quantity of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]){
  assert.equal(giveItem(player,'potion',quantity),false);
  assert.deepEqual(player.inventory,['potion']);
 }
 assert.equal(giveItem(player,'',1),false);
 assert.equal(canGiveItem(player,'potion',2),true);
 assert.equal(giveItem(player,'potion',2),true);
 assert.deepEqual(player.inventory,[{id:'potion',quantity:3}]);
 assert.equal(inventoryCount(player,'potion'),3);
});

test('item grants reject malformed inventory containers and stack legacy entries',()=>{
 const malformed={inventory:{}};
 assert.equal(canGiveItem(malformed,'potion',1),false);
 assert.equal(giveItem(malformed,'potion',1),false);
 assert.deepEqual(malformed.inventory,{});
 const player={inventory:['Potion']};
 assert.equal(giveItem(player,'potion',2),true);
 assert.equal(player.inventory.length,1);
 assert.equal(inventoryCount(player,'potion'),3);
 assert.equal(canGiveItem({inventory:[{id:'potion',quantity:Number.MAX_SAFE_INTEGER}]},'potion',1),false);
});

test('malformed inventory entries cannot create phantom item counts',()=>{
 const player={inventory:[null,4,{id:'potion',quantity:-5},{id:'potion',quantity:'many'},{name:'potion'}]};
 assert.equal(inventoryCount(player,'potion'),1);
 assert.equal(consumeItem(player,'potion'),true);
 assert.equal(inventoryCount(player,'potion'),0);
});
