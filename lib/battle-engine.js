import {randomInt} from 'node:crypto';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

/** Shared combat accuracy calculation used by wild, dungeon and PvP battles. */
export function calculateAccuracy(attacker,defender,move){
 const speedDelta=(Number(defender?.speed)||0)-(Number(attacker?.speed)||0);
 return clamp(Math.round((move?.accuracy??90)+(Number(attacker?.accuracyBonus)||0)-clamp(speedDelta*0.30,-12,18)),35,100);
}

/** Shared base damage calculation. Returns the type multiplier for battle narration. */
export function calculateDamage(attacker,defender,move,boost=1,resolveMatchup){
 const affinity=typeof resolveMatchup==='function'?resolveMatchup(move?.type||attacker?.combatType||'neutral',defender?.combatType||'neutral'):{multiplier:1,label:'normal'};
 const offense=(Number(attacker?.attack)||1)*0.65*boost+(Number(move?.power)||1)*0.80;
 const mitigation=(Number(defender?.defense)||0)*0.46;
 return {damage:Math.max(1,Math.round(Math.max(1,offense-mitigation)*(affinity.multiplier||1))),effectiveness:affinity.label,multiplier:affinity.multiplier||1};
}

/** Resolve one hit/miss consistently. RNG injection makes regression tests deterministic. */
export function resolveAttack({attacker,defender,move,boost=1,resolveMatchup,roll=randomInt,variance=0}){
 const accuracy=calculateAccuracy(attacker,defender,move);
 if(roll(100)>=accuracy)return {damage:0,miss:true,accuracy,effectiveness:'miss'};
 const result=calculateDamage(attacker,defender,move,boost,resolveMatchup);
 const damage=Math.max(1,result.damage+(variance?roll(variance*2+1)-variance:0));
 if(defender&&Number.isFinite(Number(defender.hp)))defender.hp=Math.max(0,Number(defender.hp)-damage);
 return {damage,miss:false,accuracy,effectiveness:result.effectiveness,multiplier:result.multiplier};
}

export function clampBattleValue(value,min,max){return clamp(value,min,max)}
