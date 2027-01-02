import test from 'node:test';
import assert from 'node:assert/strict';
import {useSupply,USABLE_ITEMS} from '../lib/item-effects.js';
import {inventoryCount} from '../lib/items.js';
import {partyDragon} from '../lib/collection.js';
import {DUNGEON_REWARD_IDS,itemGuidance} from '../lib/item-guidance.js';
import {MART_ITEMS} from '../lib/catalog.js';

function dragon(id,attack=10,hp=50,maxHp=100){
 return {id,species:id,level:50,hp,maxHp,attack,defense:10,speed:10,crit:5,moves:[]};
}
function player(){
 const first=dragon('first'),second=dragon('second');
 return {dragons:[first,second],party:['second','first'],activeDragonId:'second',inventory:[]};
}
test('dungeon rewards all have a visible use route and direct-use command',()=>{
 for(const id of DUNGEON_REWARD_IDS){
  const item=MART_ITEMS[id];
  assert.ok(item,id+' must exist in the item catalog');
  const info=itemGuidance(item);
  assert.match(info.route,/!useitem/);
  assert.equal(info.consumable,true);
 }
});
test('useSupply targets the selected party position rather than raw dragon-array order',()=>{
 const p=player(),target=partyDragon(p,1);
 p.inventory=[{id:'furycrystal',quantity:1}];
 const result=useSupply(p,'furycrystal',1);
 assert.equal(result.dragon,'second');
 assert.equal(target.attack,12);
 assert.equal(inventoryCount(p,'furycrystal'),0);
});
test('failed item use preserves the item and does not alter the target',()=>{
 const p=player(),target=partyDragon(p,1);
 target.hp=target.maxHp;
 p.inventory=[{id:'potion',quantity:1}];
 const result=useSupply(p,'potion',1);
 assert.match(result.error,/below max HP/);
 assert.equal(inventoryCount(p,'potion'),1);
 assert.equal(target.hp,target.maxHp);
});
test('primalstone grants its stated permanent maximum HP upgrade and consumes once',()=>{
 const p=player(),target=partyDragon(p,1);
 p.inventory=[{id:'primalstone',quantity:1}];
 const before=target.maxHp;
 const result=useSupply(p,'primalstone',1);
 assert.equal(target.maxHp,before+10);
 assert.equal(inventoryCount(p,'primalstone'),0);
 assert.ok(result.hp>50);
});
test('invalid party slots and unavailable training effects do not consume items',()=>{
 const p=player();
 p.inventory=[{id:'furycrystal',quantity:1}];
 assert.match(useSupply(p,'furycrystal',7).error,/slot/);
 assert.equal(inventoryCount(p,'furycrystal'),1);
 p.inventory=[{id:'skillscroll',quantity:1}];
 const result=useSupply(p,'skillscroll',1);
 assert.match(result.error,/No available training upgrade/);
 assert.equal(inventoryCount(p,'skillscroll'),1);
});
test('usable item registry contains each dungeon reward',()=>{
 for(const id of DUNGEON_REWARD_IDS)assert.ok(USABLE_ITEMS.includes(id),id+' must be directly usable');
});
