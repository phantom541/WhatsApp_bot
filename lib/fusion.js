// Dragon Fusion: two eligible dragons with compatible elements combine into a unique species.
// Fusion is rare, costs Berries and a Fusion Core, and always preserves both original dragons.
import {randomInt,randomUUID} from 'node:crypto';
import {dragonProfile,combatStats} from './dragon-combat-profile.js';
import {ensureMoves} from './moves.js';
import {consumeItem,inventoryCount} from './items.js';
import {ensurePersonality} from './personality.js';

export const FUSION_MIN_LEVEL=40;
export const FUSION_MIN_BOND=25;
export const FUSION_COST=5000;
export const FUSION_MATERIAL='fusioncore';
export const FUSION_COOLDOWN_MS=10*60*1000;
export const FUSION_MATERIAL_NAME='Fusion Core';
export const FUSION_CLASS_LABELS=Object.freeze({strike:'Strike',stoker:'Stoker',boulder:'Boulder',mystery:'Mystery',tidal:'Tidal',sharp:'Sharp',tracker:'Tracker'});
export const FUSION_CLASS_EMOJI=Object.freeze({strike:'⚡',stoker:'🔥',boulder:'🪨',mystery:'🕵️',tidal:'🌊',sharp:'⚔️',tracker:'👃'});
const normalize=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const pairKey=(a,b)=>[a,b].sort().join('+');

const recipe=(id,elements,species,dragonClassKey,combatType,ability,description)=>({
 id,elements:Object.freeze(elements.slice().sort()),species,dragonClass:FUSION_CLASS_LABELS[dragonClassKey],dragonClassKey,
 origin:'Fusion',rarity:'Mythic',powerTier:5,combatType,ability,description,
 fusionElements:Object.freeze(elements.slice().sort())
});

export const FUSION_RECIPES=Object.freeze([
 recipe('stormfire',['ember','storm'],'Stormfire Dragon','stoker','storm','Stormfire Burst','A blazing storm hybrid that burns and shocks at the same time.'),
 recipe('nightfrost',['frost','shadow'],'Nightfrost Dragon','mystery','frost','Nightfrost Veil','A silent frost hybrid born from shadow and ice.'),
 recipe('ironclad',['stone','metal'],'Ironclad Dragon','boulder','metal','Ironclad Bulwark','An armored hybrid with unbreakable scales.'),
 recipe('steamscale',['ember','tide'],'Steamscale Dragon','tidal','tide','Steamscale Surge','A scalding steam hybrid that hides in thick mist.'),
 recipe('thornshade',['bloom','shadow'],'Thornshade Dragon','tracker','bloom','Thornshade Bloom','A creeping hybrid that hunts from dark thickets.'),
 recipe('glacierflame',['ember','frost'],'Glacierflame Dragon','stoker','ember','Glacierflame Fang','A rare hybrid that wields fire and ice together.'),
 recipe('voidtide',['shadow','tide'],'Voidtide Dragon','mystery','shadow','Voidtide Abyss','A deep-sea hybrid that drags prey into darkness.')
]);

export const FUSION_SPECIES=Object.freeze(Object.fromEntries(FUSION_RECIPES.map(entry=>[normalize(entry.species),entry])));
const RECIPE_BY_PAIR=new Map(FUSION_RECIPES.map(entry=>[pairKey(entry.elements[0],entry.elements[1]),entry]));

export function fusionSpeciesInfo(name){
 return FUSION_SPECIES[normalize(name)]||null;
}

export function elementOf(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 const type=dragon.combatType||dragon.fusion?.combatType;
 if(type)return String(type).toLowerCase();
 return dragonProfile(dragon.species,dragon.dragonClass).type;
}

export function fusionRecipeFor(dragonA,dragonB){
 const a=elementOf(dragonA),b=elementOf(dragonB);
 if(!a||!b)return null;
 return RECIPE_BY_PAIR.get(pairKey(a,b))||null;
}

export function fusionEligibility(dragon){
 if(!dragon)return 'That party slot is empty.';
 if((Number(dragon.hp)||0)<=0)return dragon.species+' has fainted. Heal it before fusion.';
 if((Number(dragon.level)||0)<FUSION_MIN_LEVEL)return dragon.species+' must reach level '+FUSION_MIN_LEVEL+' to fuse.';
 if((Number(dragon.bond)||0)<FUSION_MIN_BOND)return dragon.species+' needs Trusted bond ('+FUSION_MIN_BOND+') to fuse.';
 return null;
}

function createFusedDragon(recipe,parentA,parentB,level,now){
 const classKey=recipe.dragonClassKey;
 const profile=dragonProfile(recipe.species,classKey);
 const stats=combatStats(recipe.species,classKey,level,recipe.powerTier);
 const dragon={
  id:randomUUID(),species:recipe.species,dragonClass:recipe.dragonClass,element:recipe.dragonClass,
  emoji:FUSION_CLASS_EMOJI[classKey]||'✨',level,xp:0,hp:stats.maxHp,maxHp:stats.maxHp,
  attack:stats.attack,defense:stats.defense,speed:stats.speed,role:profile.role,combatType:recipe.combatType,
  armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,
  jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,
  explorerEstimated:stats.explorerEstimated,ability:recipe.ability,rarity:recipe.rarity,powerTier:recipe.powerTier,
  origin:'Fusion',bond:0,fused:true,fusion:{
   recipe:recipe.id,elements:[...recipe.fusionElements],
   parents:[{id:parentA.id,species:parentA.species},{id:parentB.id,species:parentB.species}]
  },
  isStarter:false,tradable:true,acquiredAt:new Date(now).toISOString()
 };
 ensurePersonality(dragon);
 ensureMoves(dragon);
 return dragon;
}

export function fuseDragons(p,slotA,slotB,now=Date.now()){
 if(!p||typeof p!=='object')return {error:'Register as a rider first.'};
 const a=Number(slotA),b=Number(slotB);
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||a>6||b<1||b>6)return {error:'Choose two party slots from 1 to 6. Example: !fuse 1 2'};
 if(a===b)return {error:'Choose two different party dragons.'};
 const party=Array.isArray(p.party)?p.party:[];
 const findDragon=id=>Array.isArray(p.dragons)?p.dragons.find(d=>d&&typeof d==='object'&&!Array.isArray(d)&&String(d.id)===String(id)):null;
 const dragonA=findDragon(party[a-1]),dragonB=findDragon(party[b-1]);
 if(!dragonA||!dragonB)return {error:'Both party slots must hold a dragon.'};
 const problem=fusionEligibility(dragonA)||fusionEligibility(dragonB);
 if(problem)return {error:problem};
 const recipe=fusionRecipeFor(dragonA,dragonB);
 if(!recipe)return {error:elementOf(dragonA)+' + '+elementOf(dragonB)+' is not a known fusion recipe. Check the fusion recipe list.'};
 if((Number(p.coins)||0)<FUSION_COST)return {error:'Fusion costs '+FUSION_COST.toLocaleString('en-US')+' Berries. Your pouch has '+(Number(p.coins)||0)+'.'};
 if(p.lastFusionAt&&now-p.lastFusionAt<FUSION_COOLDOWN_MS)return {error:'The fusion chamber needs rest. Try again in '+Math.ceil((FUSION_COOLDOWN_MS-(now-p.lastFusionAt))/1000)+'s.'};
 if(!inventoryCount(p,FUSION_MATERIAL))return {error:'Fusion needs 1 '+FUSION_MATERIAL_NAME+'. Defeat dungeon bosses or Colossi to find one.'};
 if(!consumeItem(p,FUSION_MATERIAL))return {error:'Fusion needs 1 '+FUSION_MATERIAL_NAME+'.'};
 p.coins=(Number(p.coins)||0)-FUSION_COST;
 p.lastFusionAt=now;
 const level=Math.max(5,Math.min(100,Math.round(((Number(dragonA.level)||5)+(Number(dragonB.level)||5))/2)));
 const dragon=createFusedDragon(recipe,dragonA,dragonB,level,now);
 if(!Array.isArray(p.dragons))p.dragons=[];
 if(!Array.isArray(p.party))p.party=[];
 if(!Array.isArray(p.den))p.den=[];
 p.dragons.push(dragon);
 const destination=p.party.length<6?'party':'den';
 p[destination].push(dragon.id);
 return {
  ok:true,dragon,species:dragon.species,dragonClass:dragon.dragonClass,level,ability:dragon.ability,
  destination,recipe:{id:recipe.id,elements:[...recipe.fusionElements]},
  parents:[{id:dragonA.id,species:dragonA.species},{id:dragonB.id,species:dragonB.species}],
  cost:FUSION_COST,coins:p.coins
 };
}

export function fusionRecipeLines(){
 return FUSION_RECIPES.map(entry=>'┃ '+entry.fusionElements.map(e=>e.toUpperCase()).join(' + ')+' → '+entry.species+' (Lv '+FUSION_MIN_LEVEL+'+, Trusted bond)');
}
