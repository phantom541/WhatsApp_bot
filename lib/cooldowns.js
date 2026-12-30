/**
 * Shared cooldown primitives. Player deadlines are persisted in player.cooldowns;
 * legacy timestamp fields are mirrored during migration for backward compatibility.
 */
export function cooldownRemaining(player,key,duration,now=Date.now(),legacyField=null){
  if(!player||typeof key!=='string'||!Number.isFinite(duration)||duration<0)return 0;
  const stored=Number(player.cooldowns?.[key]);
  const legacy=legacyField?Number(player[legacyField]):0;
  const deadline=Number.isFinite(stored)&&stored>0?stored:(Number.isFinite(legacy)&&legacy>0?legacy+duration:0);
  return Math.max(0,deadline-now);
}
export function setCooldown(player,key,duration,now=Date.now(),legacyField=null){
  if(!player||typeof key!=='string'||!Number.isFinite(duration)||duration<0||!Number.isFinite(now))throw new TypeError('Invalid cooldown arguments.');
  player.cooldowns||={};
  player.cooldowns[key]=now+duration;
  if(legacyField)player[legacyField]=now;
  return player.cooldowns[key];
}
export function consumeCooldown(player,key,duration,now=Date.now(),legacyField=null){
  const remaining=cooldownRemaining(player,key,duration,now,legacyField);
  if(remaining>0)return {allowed:false,remaining};
  setCooldown(player,key,duration,now,legacyField);
  return {allowed:true,remaining:0,expiresAt:now+duration};
}
export function clearCooldown(player,key,legacyField=null){
  if(player?.cooldowns)delete player.cooldowns[key];
  if(legacyField&&player)player[legacyField]=0;
}
export function clearAllCooldowns(player,legacyFields=[]){
  if(!player)return;
  player.cooldowns={};
  for(const field of legacyFields)player[field]=0;
}
export function cooldownStoreRemaining(store,key,duration,now=Date.now()){
  const deadline=Number(store?.get(key)||0);
  return Math.max(0,deadline-now);
}
export function consumeCooldownStore(store,key,duration,now=Date.now()){
  const remaining=cooldownStoreRemaining(store,key,duration,now);
  if(remaining>0)return {allowed:false,remaining};
  store.set(key,now+duration);
  return {allowed:true,remaining:0,expiresAt:now+duration};
}
