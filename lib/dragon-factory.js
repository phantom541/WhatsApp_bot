import {randomUUID} from 'node:crypto';
import {dragonSpeciesInfo,DRAGON_CLASSES} from './dragons.js';
import {dragonProfile,combatStats} from './dragon-combat-profile.js';
import {ensureMoves,equipRandomMythicalMoves,equipTopMythicalMoves} from './moves.js';
import {mythicalInfo} from './mythicals.js';
import {ensurePersonality} from './personality.js';

function safeStat(value,fallback,{min=1,max=1000000}={}){
 const number=Number(value);
 if(!Number.isFinite(number)||number<=0)return fallback;
 return Math.max(min,Math.min(max,Math.floor(number)));
}

export function createCapturedDragon(encounter){
 const info=dragonSpeciesInfo(encounter?.species);
 if(!info)return null;
 const cls=DRAGON_CLASSES[info.dragonClass];
 if(!cls)return null;
 const level=safeStat(encounter.level,1,{min:1,max:100});
 const red=info.species==='Red Fury',myth=mythicalInfo(info.species);
 const profile=dragonProfile(info.species,info.dragonClass);
 const stats=combatStats(info.species,info.dragonClass,level,info.powerTier);
 const maxHp=safeStat(encounter.maxHp,stats.maxHp);
 const dragon={
  id:randomUUID(),species:info.species,dragonClass:cls.label,element:cls.label,emoji:myth?'🌟':red?'🔴':cls.emoji,
  level,xp:0,hp:maxHp,maxHp,attack:safeStat(encounter.attack,stats.attack),
  defense:safeStat(encounter.defense,stats.defense),speed:safeStat(encounter.speed,stats.speed),
  role:profile.role,combatType:profile.type,armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated,ability:myth?.ability||(red?'Crimson Stormfire':cls.ability),
  rarity:info.rarity,powerTier:info.powerTier,origin:info.origin,isStarter:false,tradable:true,
  mythical:Boolean(myth),mythicalClass:info.mythicalClass,mythicalWeakness:myth?.weakness,mythicalResist:myth?.passive?.resist,
  acquiredAt:new Date().toISOString()
 };
 ensurePersonality(dragon);
 ensureMoves(dragon);
 if(myth){if(encounter?.mythicalTopMoves)equipTopMythicalMoves(dragon);else equipRandomMythicalMoves(dragon);}
 return dragon;
}
