import test from 'node:test';
import assert from 'node:assert/strict';
import {USABLE_ITEMS,useSupply} from '../lib/item-effects.js';
import {giveItem,inventoryCount} from '../lib/items.js';
import {DUNGEON_REWARD_IDS,resolveItem,itemGuidance} from '../lib/item-guidance.js';

test('every dungeon boss reward is directly usable and has a player-facing usage route',()=>{
 for(const id of DUNGEON_REWARD_IDS){
  assert.ok(USABLE_ITEMS.includes(id),id+' is missing from the direct-use list');
  const info=itemGuidance(resolveItem(id));
  assert.ok(info?.route.includes('!useitem'),id+' has no use command');
  assert.equal(info.consumable,true,id+' should be consumed on a successful upgrade');
 }
});
test('each dungeon reward upgrades its selected dragon and consumes only one item',()=>{
 for(const id of DUNGEON_REWARD_IDS){
  const dragon={id:'d1',species:'Test Dragon',hp:100,maxHp:100,attack:10,defense:10,speed:10,crit:10,level:20,xp:0,totalXp:0,moves:[]};
  const player={dragons:[dragon],party:['d1'],den:[],inventory:[]};
  assert.equal(giveItem(player,id,2),true);
  const before={...dragon};
  const result=useSupply(player,id,1);
  assert.ok(result?.dragon,id+' did not return a successful result');
  assert.equal(inventoryCount(player,id),1,id+' did not consume exactly one item');
  if(id==='primalstone')assert.ok(dragon.maxHp>before.maxHp,'Primal Stone did not increase max HP');
  else assert.ok(dragon.attack>before.attack||dragon.defense>before.defense||dragon.speed>before.speed||dragon.crit>before.crit,id+' did not apply a stat change');
 }
});
