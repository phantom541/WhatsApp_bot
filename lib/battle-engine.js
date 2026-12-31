import {randomInt} from 'node:crypto';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

/** Shared combat accuracy calculation used by wild, dungeon and PvP battles. */
export function calculateAccuracy(attacker,defender,move){
 // Status moves carry 0 accuracy. They always take effect and deal no damage.
 if(Number(move?.accuracy)===0||move?.status===true)return 100;
 const speedDelta=(Number(defender?.speed)||0)-(Number(attacker?.speed)||0);
 return clamp(Math.round((move?.accuracy??90)+(Number(attacker?.accuracyBonus)||0)-clamp(speedDelta*0.30,-12,18)),35,100);
}

/** Shared base damage calculation. Returns the type multiplier for battle narration. */
export function calculateDamage(attacker,defender,move,boost=1,resolveMatchup){
 const affinity=typeof resolveMatchup==='function'?resolveMatchup(move?.type||attacker?.combatType||'neutral',defender?.combatType||'neutral'):{multiplier:1,label:'normal'};
 const offense=(Number(attacker?.attack)||1)*0.65*boost+(Number(move?.power)||1)*0.80;
 const mitigation=(Number(defender?.defense)||0)*0.46;
 let multiplier=affinity.multiplier||1;
 if(defender?.mythical){
  if(defender.mythicalWeakness&&move?.type===defender.mythicalWeakness)multiplier*=1.25;
  else if(!move?.mythical)multiplier*=1-(Number(defender.mythicalResist)||0.15);
 }
 return {damage:Math.max(1,Math.round(Math.max(1,offense-mitigation)*multiplier)),effectiveness:affinity.label,multiplier};
}

/** Resolve one hit/miss consistently. RNG injection makes regression tests deterministic. */
export function resolveAttack({attacker,defender,move,boost=1,resolveMatchup,roll=randomInt,variance=0}){
 const accuracy=calculateAccuracy(attacker,defender,move);
 if(Number(move?.accuracy)===0||move?.status===true){
  // A 0-power status move never damages the target. Its effect is applied by the battle layer.
  return {damage:0,miss:false,accuracy:100,effectiveness:'status',multiplier:1,status:true};
 }
 if(roll(100)>=accuracy)return {damage:0,miss:true,accuracy,effectiveness:'miss'};
 const result=calculateDamage(attacker,defender,move,boost,resolveMatchup);
 const damage=Math.max(1,result.damage+(variance?roll(variance*2+1)-variance:0));
 if(defender&&Number.isFinite(Number(defender.hp)))defender.hp=Math.max(0,Number(defender.hp)-damage);
 return {damage,miss:false,accuracy,effectiveness:result.effectiveness,multiplier:result.multiplier};
}

export function clampBattleValue(value,min,max){return clamp(value,min,max)}
