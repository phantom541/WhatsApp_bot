export const ITEMS=Object.freeze({
 potion:{name:'Potion',price:25,heal:40,description:'Restore 40 HP to active dragon'},
 superpotion:{name:'Super Potion',price:65,heal:100,description:'Restore 100 HP to active dragon'},
 guardtonic:{name:'Guard Tonic',price:40,guard:0.5,description:'Halve damage from the next enemy attack'}
});

const normalize=value=>String(value??'').toLowerCase().replace(/\s+/g,'').trim();
function entryMatches(entry,wanted){
 if(typeof entry==='string')return normalize(entry)===wanted;
 if(!entry||typeof entry!=='object')return false;
 return normalize(entry.id)===wanted||normalize(entry.name)===wanted;
}
function entryQuantity(entry){
 if(typeof entry==='string')return 1;
 if(!entry||typeof entry!=='object')return 0;
 const quantity=entry.quantity===undefined?1:Number(entry.quantity);
 return Number.isSafeInteger(quantity)&&quantity>0?quantity:0;
}
export function inventoryCount(player,key){
 if(!Array.isArray(player?.inventory))return 0;
 const wanted=normalize(key);
 if(!wanted)return 0;
 return player.inventory.reduce((total,entry)=>{
  if(!entryMatches(entry,wanted))return total;
  const quantity=entryQuantity(entry);
  return total>Number.MAX_SAFE_INTEGER-quantity?Number.MAX_SAFE_INTEGER:total+quantity;
 },0);
}
export function consumeItem(player,key){
 if(!Array.isArray(player?.inventory))return false;
 const wanted=normalize(key);
 if(!wanted)return false;
 const index=player.inventory.findIndex(entry=>entryMatches(entry,wanted)&&entryQuantity(entry)>0);
 if(index<0)return false;
 const entry=player.inventory[index];
 if(typeof entry==='object'&&entryQuantity(entry)>1)entry.quantity=entryQuantity(entry)-1;
 else player.inventory.splice(index,1);
 return true;
}
export function canGiveItem(player,key,quantity=1){
 return Boolean(player&&typeof player==='object'&&typeof key==='string'&&key.trim()&&Number.isSafeInteger(quantity)&&quantity>0&&
  (player.inventory===undefined||Array.isArray(player.inventory))&&
  inventoryCount(player,key)<=Number.MAX_SAFE_INTEGER-quantity&&
  (!Array.isArray(player.inventory)||player.inventory.length<=Number.MAX_SAFE_INTEGER-quantity));
}
export function giveItem(player,key,quantity=1){
 if(!canGiveItem(player,key,quantity))return false;
 if(!Array.isArray(player.inventory))player.inventory=[];
 const wanted=normalize(key);
 const index=player.inventory.findIndex(entry=>entryMatches(entry,wanted)&&entryQuantity(entry)>0);
 if(index>=0){
  const entry=player.inventory[index];
  const total=entryQuantity(entry)+quantity;
  if(!Number.isSafeInteger(total))return false;
  if(typeof entry==='string')player.inventory[index]={id:entry,quantity:total};
  else entry.quantity=total;
 }else{
  player.inventory.push({id:key,quantity});
 }
 return true;
}
