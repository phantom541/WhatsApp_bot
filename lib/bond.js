// Dragon Bond: grows from battles won together. Bond tiers give a small, capped stat bonus.
// Each dragon also has a bond personality (trait) and, at Soulbound, a unique Bond Skill.
import {bondGainFor} from './personality.js';
export const BOND_MAX=100;
export const BOND_GAINS=Object.freeze({wild:2,dungeon:1,boss:3,pvp:3,raid:3,explore:1});
export const BOND_TIERS=Object.freeze([
 {min:0,name:'Wary',bonus:0},
 {min:25,name:'Trusted',bonus:0.05},
 {min:50,name:'Loyal',bonus:0.10},
 {min:75,name:'Bonded',bonus:0.15},
 {min:100,name:'Soulbound',bonus:0.20}
]);
export const AWAKEN_LEVEL=100;
export const AWAKENED_BONUS=0.10;
export const BOND_TRAITS=Object.freeze({
 fierce:{id:'fierce',name:'Fierce',icon:'🔥',description:'+3% attack',bonuses:{attack:0.03},skill:{name:'Savage Soulblaze',description:'A blazing Soulbound strike that burns through armor.'},awakening:'Inferno Sovereign'},
 stoic:{id:'stoic',name:'Stoic',icon:'🛡️',description:'+3% defense',bonuses:{defense:0.03},skill:{name:'Aegis Roar',description:'A Soulbound roar that crushes the enemy under a wave of force.'},awakening:'Iron Sovereign'},
 swift:{id:'swift',name:'Swift',icon:'⚡',description:'+3% speed',bonuses:{speed:0.03},skill:{name:'Galefang Rush',description:'A Soulbound rush that strikes before the enemy can move.'},awakening:'Storm Sovereign'},
 keen:{id:'keen',name:'Keen',icon:'🌟',description:'+2% attack and +2% speed',bonuses:{attack:0.02,speed:0.02},skill:{name:'Starlight Dive',description:'A Soulbound dive guided by starlight.'},awakening:'Astral Sovereign'}
});
const TRAIT_ORDER=['fierce','stoic','swift','keen'];
const CLASS_TYPES={strike:'storm',stoker:'ember',boulder:'stone',mystery:'shadow',tidal:'tide',sharp:'metal',tracker:'bloom'};
export const BOND_SKILL_POWER=200;
export const AWAKENED_SKILL_POWER=260;

export function bondValue(dragon){
 const n=Number(dragon?.bond);
 if(!Number.isFinite(n)||n<=0)return 0;
 return Math.min(BOND_MAX,Math.floor(n));
}

export function bondTier(dragon){
 const value=bondValue(dragon);
 let tier=BOND_TIERS[0];
 for(const entry of BOND_TIERS)if(value>=entry.min)tier=entry;
 return tier;
}

export function bondMultiplier(dragon){return 1+bondTier(dragon).bonus;}

export function addBond(dragon,amount){
 if(!dragon||typeof dragon!=='object')return null;
 const gain=bondGainFor(dragon,amount);
 const before=bondValue(dragon),from=bondTier(dragon);
 dragon.bond=Math.min(BOND_MAX,before+gain);
 const to=bondTier(dragon);
 return {gain:dragon.bond-before,value:dragon.bond,before,from:from.name,to:to.name,tierUp:to.name!==from.name,multiplier:1+to.bonus};
}

export function bondLine(dragon){
 const value=bondValue(dragon),tier=bondTier(dragon);
 const bonus=tier.bonus>0?'  •  +'+Math.round(tier.bonus*100)+'% ATK/DEF/SPD':'';
 return '💞 Bond: '+value+'/'+BOND_MAX+' ('+tier.name+')'+bonus;
}

// Deterministic bond personality from species and dragon id. Older saves get one lazily.
export function bondTraitKey(dragon){
 if(!dragon||typeof dragon!=='object')return TRAIT_ORDER[0];
 if(typeof dragon.bondTrait==='string'&&Object.hasOwn(BOND_TRAITS,dragon.bondTrait))return dragon.bondTrait;
 const seed=String(dragon.species||'')+'|'+String(dragon.id||'');
 let hash=0;
 for(const ch of seed)hash=(hash*31+ch.charCodeAt(0))>>>0;
 return TRAIT_ORDER[hash%TRAIT_ORDER.length];
}

export function ensureBondTrait(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 dragon.bondTrait=bondTraitKey(dragon);
 return dragon.bondTrait;
}

export function bondTrait(dragon){
 const key=ensureBondTrait(dragon);
 return BOND_TRAITS[key]||BOND_TRAITS.fierce;
}

// Trait bonuses are a bond milestone: they apply from Trusted (bond 25) upward.
export const TRAIT_UNLOCK_BOND=25;
export function traitBonuses(dragon){
 if(!dragon||typeof dragon!=='object'||bondValue(dragon)<TRAIT_UNLOCK_BOND)return {};
 const trait=bondTrait(dragon);
 return trait?{...trait.bonuses}:{};
}
export function bondTraitLine(dragon){
 const trait=bondTrait(dragon);
 return trait.icon+' Trait: '+trait.name+' ('+trait.description+')'+(bondValue(dragon)>=TRAIT_UNLOCK_BOND?'  •  active':'  •  unlocks at bond '+TRAIT_UNLOCK_BOND);
}

// A Bond Skill unlocks at Soulbound (bond 100). Awakening raises its power.
export function bondSkillFor(dragon){
 if(bondValue(dragon)<BOND_MAX)return null;
 const trait=bondTrait(dragon);
 const type=CLASS_TYPES[String(dragon?.dragonClass||'').toLowerCase()]||'storm';
 const awakened=Boolean(dragon?.awakened);
 return {name:trait.skill.name,power:awakened?AWAKENED_SKILL_POWER:BOND_SKILL_POWER,accuracy:100,type,description:trait.skill.description+' (once per battle)',bondSkill:true};
}

export function bondSkillLine(dragon){
 const skill=bondSkillFor(dragon);
 if(!skill)return '✦ Bond Skill: locked — reach Soulbound (bond 100)';
 return '✦ Bond Skill: '+skill.name+' (PWR '+skill.power+', '+skill.accuracy+'%)';
}

export function canAwaken(dragon){
 if(!dragon||typeof dragon!=='object')return {error:'Dragon not found.'};
 if(dragon.awakened)return {error:'This dragon is already awakened ('+(dragon.awakeningPath||'Sovereign')+').'};
 if((Number(dragon.level)||0)<AWAKEN_LEVEL)return {error:'Awakening requires dragon level '+AWAKEN_LEVEL+'.'};
 if(bondValue(dragon)<BOND_MAX)return {error:'Awakening requires Soulbound bond (100/100).'};
 return {ok:true};
}

export function awakenDragon(dragon){
 const check=canAwaken(dragon);
 if(check.error)return {error:check.error};
 const trait=bondTrait(dragon);
 dragon.awakened=true;
 dragon.awakeningPath=trait.awakening;
 dragon.awakenedAt=new Date().toISOString();
 return {path:trait.awakening,skill:bondSkillFor(dragon),name:dragon.species};
}

export function awakeningLine(dragon){
 if(!dragon?.awakened)return '';
 return '✨ Awakening: '+dragon.awakeningPath+' (+'+Math.round(AWAKENED_BONUS*100)+'% ATK/DEF/SPD)';
}
