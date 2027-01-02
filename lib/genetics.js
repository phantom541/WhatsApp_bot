// Dragon genetics and breeding: parents pass genes and a bond trait to an egg.
// Rare mutations give a small permanent stat bonus. Genomes do not change stats by themselves.
import {randomInt,randomUUID} from 'node:crypto';
import {dragonSpeciesInfo,DRAGON_CLASSES} from './dragons.js';
import {dragonProfile,combatStats} from './dragon-combat-profile.js';
import {ensureMoves} from './moves.js';
import {isMythicalSpecies} from './mythicals.js';
import {bondTraitKey,ensureBondTrait,bondValue,TRAIT_UNLOCK_BOND} from './bond.js';
import {GENOME_GENES,GENE_MIN,GENE_MAX,ensureGenome,mutationOf,MUTATIONS} from './genome.js';
import {ensurePersonality} from './personality.js';

export {GENOME_GENES,GENE_MIN,GENE_MAX,MUTATIONS,ensureGenome,genomeLine,mutationOf,mutationBonuses,mutationLine} from './genome.js';
export const BREED_MIN_LEVEL=20;
export const BREED_MIN_BOND=TRAIT_UNLOCK_BOND;
export const BREED_COST=3000;
export const BREED_COOLDOWN_MS=5*60*1000;
export const EGG_HATCH_MS=2*60*1000;
export const BREED_MAX_EGGS=3;
export const BREED_HATCH_LEVEL=5;
export const MUTATION_CHANCE=12;
const MUTATION_ORDER=Object.keys(MUTATIONS);
const clampGene=value=>Math.max(GENE_MIN,Math.min(GENE_MAX,Math.round(Number(value)||0)));

export function parentEligibility(dragon,now=Date.now()){
 if(!dragon)return 'That party slot is empty.';
 if(dragon.guildBound||dragon.guildDragon)return 'Guild Dragons are bound to their guild and cannot be bred or duplicated.';
 if(isMythicalSpecies(dragon.species))return 'Mythical dragons cannot be bred or duplicated.';
 if((Number(dragon.hp)||0)<=0)return dragon.species+' has fainted. Heal it before breeding.';
 if((Number(dragon.level)||0)<BREED_MIN_LEVEL)return dragon.species+' must reach level '+BREED_MIN_LEVEL+' to breed.';
 if(bondValue(dragon)<BREED_MIN_BOND)return dragon.species+' needs Trusted bond ('+BREED_MIN_BOND+') to breed.';
 return null;
}

function childSpecies(dragon){
 const info=dragonSpeciesInfo(dragon.species);
 return info?.baseSpecies||info?.species||dragon.species;
}

function makeEgg(p,a,b,now){
 const genomeA=ensureGenome(a),genomeB=ensureGenome(b);
 const genome={};
 for(const gene of GENOME_GENES){
  const inherited=randomInt(2)===0?genomeA[gene]:genomeB[gene];
  genome[gene]=clampGene(inherited+randomInt(-1,2));
 }
 const trait=randomInt(2)===0?bondTraitKey(a):bondTraitKey(b);
 const mutationKey=randomInt(100)<MUTATION_CHANCE?MUTATION_ORDER[randomInt(MUTATION_ORDER.length)]:null;
 const species=randomInt(2)===0?childSpecies(a):childSpecies(b);
 const info=dragonSpeciesInfo(species);
 const dragonClass=info?.dragonClass||String(a.dragonClass||b.dragonClass||'strike').toLowerCase();
 const egg={
  id:randomUUID(),
  species,
  dragonClass,
  trait,
  genome,
  mutation:mutationKey,
  parents:{
   a:{id:a.id,species:a.species},
   b:{id:b.id,species:b.species}
  },
  laidAt:now,
  hatchAt:now+EGG_HATCH_MS
 };
 return egg;
}

export function eggLine(egg,now=Date.now()){
 const ready=egg.hatchAt<=now;
 const left=Math.max(0,Math.ceil((egg.hatchAt-now)/1000));
 const mutation=mutationOf(egg);
 return '🥚 '+(egg.species||'Dragon')+' egg — '+(ready?'ready to hatch with +hatch':left+'s left')+(mutation?'  •  '+mutation.icon+' '+mutation.name:'');
}

export function breedDragons(p,slotA,slotB,now=Date.now()){
 if(!p||typeof p!=='object')return {error:'Register as a rider first.'};
 if((Number(p.coins)||0)<BREED_COST)return {error:'Breeding costs '+BREED_COST+' Berries. Your pouch has '+(Number(p.coins)||0)+'.'};
 if(p.lastBreedAt&&now-p.lastBreedAt<BREED_COOLDOWN_MS){
  return {error:'Your dragons need rest before breeding again. Try again in '+Math.ceil((BREED_COOLDOWN_MS-(now-p.lastBreedAt))/1000)+'s.'};
 }
 if(!Array.isArray(p.eggs))p.eggs=[];
 if(p.eggs.length>=BREED_MAX_EGGS)return {error:'You already have '+BREED_MAX_EGGS+' eggs. Hatch them first with !hatch.'};
 const a=Number(slotA),b=Number(slotB);
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||a>6||b<1||b>6)return {error:'Choose two party slots from 1 to 6. Example: !breed 1 2'};
 if(a===b)return {error:'Choose two different party dragons.'};
 const party=Array.isArray(p.party)?p.party:[];
 const findDragon=id=>Array.isArray(p.dragons)?p.dragons.find(d=>d&&typeof d==='object'&&!Array.isArray(d)&&String(d.id)===String(id)):null;
 const dragonA=findDragon(party[a-1]),dragonB=findDragon(party[b-1]);
 if(!dragonA||!dragonB)return {error:'Both party slots must hold a dragon.'};
 const problem=parentEligibility(dragonA,now)||parentEligibility(dragonB,now);
 if(problem)return {error:problem};
 p.coins=(Number(p.coins)||0)-BREED_COST;
 p.lastBreedAt=now;
 const egg=makeEgg(p,dragonA,dragonB,now);
 p.eggs.push(egg);
 const mutation=mutationOf(egg);
 return {
  ok:true,
  egg,
  species:egg.species,
  trait:egg.trait,
  genome:{...egg.genome},
  mutation:mutation?{id:mutation.id,name:mutation.name,icon:mutation.icon,description:mutation.description}:null,
  cost:BREED_COST,
  coins:p.coins,
  hatchAt:egg.hatchAt,
  parents:{a:dragonA.species,b:dragonB.species}
 };
}

function createHatchedDragon(egg,now){
 const info=dragonSpeciesInfo(egg.species)||dragonSpeciesInfo('Night Fury');
 const classKey=DRAGON_CLASSES[info.dragonClass]?info.dragonClass:(DRAGON_CLASSES[egg.dragonClass]?egg.dragonClass:'strike');
 const cls=DRAGON_CLASSES[classKey];
 const profile=dragonProfile(info.species,classKey);
 const stats=combatStats(info.species,classKey,BREED_HATCH_LEVEL,info.powerTier);
 const dragon={
  id:randomUUID(),species:info.species,dragonClass:cls.label,element:cls.label,emoji:cls.emoji,
  level:BREED_HATCH_LEVEL,xp:0,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
  role:profile.role,combatType:profile.type,armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,
  jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated,
  ability:cls.ability,rarity:info.rarity,powerTier:info.powerTier,origin:info.origin,
  bond:0,bondTrait:egg.trait,genome:{...egg.genome},mutation:egg.mutation||null,
  parents:egg.parents?{...egg.parents}:null,bred:true,isStarter:false,tradable:true,
  acquiredAt:new Date(now).toISOString(),hatchedAt:new Date(now).toISOString()
 };
 ensureBondTrait(dragon);
 ensurePersonality(dragon);
 ensureMoves(dragon);
 return dragon;
}

export function hatchEggs(p,now=Date.now()){
 if(!p||typeof p!=='object')return {error:'Register as a rider first.'};
 if(!Array.isArray(p.eggs))p.eggs=[];
 if(!Array.isArray(p.dragons))p.dragons=[];
 if(!Array.isArray(p.party))p.party=[];
 if(!Array.isArray(p.den))p.den=[];
 const ready=p.eggs.filter(egg=>egg&&Number(egg.hatchAt)<=now);
 const waiting=p.eggs.filter(egg=>!egg||Number(egg.hatchAt)>now);
 if(!ready.length)return {error:'No eggs are ready to hatch yet. Check your eggs with !breed.'};
 const hatched=[];
 for(const egg of ready){
  const dragon=createHatchedDragon(egg,now);
  p.dragons.push(dragon);
  const destination=p.party.length<6?'party':'den';
  p[destination].push(dragon.id);
  const mutation=mutationOf(dragon);
  hatched.push({egg,dragon,destination,mutation,item:egg.item||null});
 }
 p.eggs=waiting;
 return {
  ok:true,
  hatched:hatched.map(entry=>({
   id:entry.dragon.id,
   species:entry.dragon.species,
   dragonClass:entry.dragon.dragonClass,
   level:entry.dragon.level,
   trait:entry.dragon.bondTrait,
   genome:{...entry.dragon.genome},
   mutation:entry.mutation?{id:entry.mutation.id,name:entry.mutation.name,icon:entry.mutation.icon,description:entry.mutation.description}:null,
   destination:entry.destination,
   parents:entry.dragon.parents
  })),
  eggsLeft:p.eggs.length
 };
}
