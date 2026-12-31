// Dynamic Dragon Personalities: one deterministic personality per dragon that changes gameplay.
// This module is pure (no imports) so bond, combat and collection systems can use it safely.
export const PERSONALITIES=Object.freeze({
 fierce:{id:'fierce',name:'Fierce',icon:'🔥',description:'Offensive bonus: +6% attack',bonuses:{attack:0.06}},
 loyal:{id:'loyal',name:'Loyal',icon:'💞',description:'Bond grows faster: +50% bond gain from Trusted (25) upward',bonuses:{},bondGainMult:1.5},
 cunning:{id:'cunning',name:'Cunning',icon:'🃏',description:'Tactical bonus: +7 move accuracy',bonuses:{},accuracyBonus:7},
 guardian:{id:'guardian',name:'Guardian',icon:'🛡️',description:'Defensive bonus: +6% defense',bonuses:{defense:0.06}},
 wild:{id:'wild',name:'Wild',icon:'🌪️',description:'Unpredictable: 12% chance each attack for a +30% damage surge',bonuses:{},surgeChance:12,surgeBonus:0.30},
 ancient:{id:'ancient',name:'Ancient',icon:'🏺',description:'Rare ability potential: +25 percentage points to rare drops',bonuses:{},rareDropBonus:0.25}
});
export const PERSONALITY_ORDER=Object.freeze(Object.keys(PERSONALITIES));
const STATS=['attack','defense','speed'];

function seedHash(seed){
 let hash=2166136261;
 for(const ch of String(seed)){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619);}
 return hash>>>0;
}

// Deterministic personality from species and dragon id. Older saves get one lazily.
export function personalityKey(dragon){
 if(!dragon||typeof dragon!=='object')return PERSONALITY_ORDER[0];
 if(typeof dragon.personality==='string'&&Object.hasOwn(PERSONALITIES,dragon.personality.toLowerCase()))return dragon.personality.toLowerCase();
 return PERSONALITY_ORDER[seedHash(String(dragon.species||'Dragon')+'|'+String(dragon.id||'')+'|personality')%PERSONALITY_ORDER.length];
}

export function ensurePersonality(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 dragon.personality=personalityKey(dragon);
 return dragon.personality;
}

export function personalityOf(dragon){
 const key=personalityKey(dragon);
 return PERSONALITIES[key]||PERSONALITIES.fierce;
}

// Only dragons with an assigned personality get the bonus. Legacy raw objects stay unchanged.
function explicitPersonality(dragon){
 const key=typeof dragon?.personality==='string'?dragon.personality.toLowerCase():null;
 return key&&Object.hasOwn(PERSONALITIES,key)?PERSONALITIES[key]:null;
}

export function personalityStatBonuses(dragon){
 const personality=explicitPersonality(dragon);
 if(!personality?.bonuses)return {};
 return {...personality.bonuses};
}

export function personalityStatMultipliers(dragon){
 const bonuses=personalityStatBonuses(dragon),multipliers={};
 for(const stat of STATS)multipliers[stat]=1+(Number(bonuses[stat])||0);
 return multipliers;
}

export function personalityAccuracyBonus(dragon){
 return Number(explicitPersonality(dragon)?.accuracyBonus)||0;
}

export function personalitySurge(dragon){
 const personality=explicitPersonality(dragon);
 if(!personality?.surgeChance)return null;
 return {chance:personality.surgeChance,bonus:personality.surgeBonus};
}

export function personalityRareDropBonus(dragon){
 return Number(explicitPersonality(dragon)?.rareDropBonus)||0;
}

// Loyal dragons gain 50% more bond once they reach the Trusted tier (25).
export function bondGainFor(dragon,amount){
 const gain=Math.max(0,Math.floor(Number(amount)||0));
 const personality=explicitPersonality(dragon);
 const bond=Math.max(0,Math.floor(Number(dragon?.bond)||0));
 if(personality?.id!=='loyal'||gain<=0||bond<25)return gain;
 return Math.max(gain,Math.round(gain*(personality.bondGainMult||1.5)));
}

export function personalityLine(dragon){
 const personality=personalityOf(dragon);
 return personality.icon+' Personality: '+personality.name+' — '+personality.description;
}
