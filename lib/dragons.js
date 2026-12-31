import {dragonProfile,combatStats,speciesHash} from './dragon-combat-profile.js';
import { FRANCHISE_DRAGONS, COLOSSAL_ARCHIVE_SPECIES } from './franchise-species.js';
import { MYTHICAL_SPECIES_ENTRIES } from './mythicals.js';
import { BOOK_DRAGONS } from './book-species.js';
import { ORIGINAL_DRAGONS, ORIGINAL_BY_NAME } from './dragon-species.js';
import { randomUUID } from 'node:crypto';
import { bondLine, bondTraitLine, bondSkillLine, awakeningLine } from './bond.js';
import { genomeLine, mutationLine } from './genome.js';
import { ensurePersonality, personalityLine } from './personality.js';
import { soulLine } from './soul.js';
import { corruptionLine } from './corruption.js';
import { fusionSpeciesInfo, FUSION_SPECIES } from './fusion.js';
import { dragonXpState } from './dragon-xp.js';
export const DRAGON_CLASSES = Object.freeze({
  strike: { label: 'Strike', emoji: '⚡', specialty: 'Speed, accuracy, intelligence', species: ['Night Fury', 'Skrill', 'Triple Stryke', 'Snow Wraith'], starter: 'Night Terror', hp: 105, attack: 19, defense: 8, speed: 19, ability: 'Lightning Strike' },
  stoker: { label: 'Stoker', emoji: '🔥', specialty: 'Firepower and sustained attacks', species: ['Monstrous Nightmare', 'Singetail', 'Typhoomerang', 'Fireworm Princess'], starter: 'Terrible Terror', hp: 125, attack: 18, defense: 10, speed: 11, ability: 'Inferno Blast' },
  boulder: { label: 'Boulder', emoji: '🪨', specialty: 'Durability and rock-based attacks', species: ['Gronckle', 'Catastrophic Quaken', 'Eruptodon', 'Cavern Crasher'], starter: 'Gronckle', hp: 160, attack: 12, defense: 20, speed: 6, ability: 'Lava Burst' },
  mystery: { label: 'Mystery', emoji: '🕵️', specialty: 'Stealth and unusual abilities', species: ['Hideous Zippleback', 'Changewing', 'Death Song', 'Armorwing', 'Dramillion'], starter: 'Hideous Zippleback', hp: 120, attack: 14, defense: 11, speed: 13, ability: 'Smoke Veil' },
  tidal: { label: 'Tidal', emoji: '🌊', specialty: 'Aquatic defense and sonic attacks', species: ['Thunderdrum', 'Scauldron', 'Seashocker', 'Submaripper', 'Shellfire'], starter: 'Scauldron', hp: 145, attack: 14, defense: 16, speed: 9, ability: 'Sonic Roar' },
  sharp: { label: 'Sharp', emoji: '⚔️', specialty: 'Precision and piercing attacks', species: ['Razorwhip', 'Timberjack', 'Speed Stinger', 'Grim Gnasher'], starter: 'Grim Gnasher', hp: 115, attack: 18, defense: 11, speed: 16, ability: 'Razor Barrage' },
  tracker: { label: 'Tracker', emoji: '👃', specialty: 'Tracking and hunting', species: ['Deadly Nadder', 'Rumblehorn', 'Mudraker'], starter: 'Rumblehorn', hp: 130, attack: 15, defense: 12, speed: 15, ability: 'Hunter Instinct' },
});
export const STARTERS = DRAGON_CLASSES;
export const STARTER_ROSTER = Object.freeze({
 strike:['Night Terror','Speed Stinger','Thunderclap','Raincutter'],
 stoker:['Terrible Terror','Fireworm','Hobgobbler','Typhoomerang'],
 boulder:['Gronckle','Whispering Death','Catastrophic Quaken','Cavern Crasher'],
 mystery:['Hideous Zippleback','Snaptrapper','Armorwing','Changewing'],
 tidal:['Scauldron','Seashocker','Thunderdrum','Tide Glider'],
 sharp:['Grim Gnasher','Razorwhip','Timberjack','Deadly Nadder'],
 tracker:['Rumblehorn','Mudraker','Trackerling','Trail Sniffer']
});
export const RED_FURY = Object.freeze({species:'Red Fury',dragonClass:'strike',origin:'Creator Original',rarity:'Legendary',powerTier:5,description:'An exceptionally rare crimson dragon with devastating stormfire abilities.'});
export const BASE_DRAGON_SPECIES = Object.freeze([...new Map([...ORIGINAL_DRAGONS,...BOOK_DRAGONS,...Object.entries(DRAGON_CLASSES).flatMap(([dragonClass,d])=>d.species.map(species=>({species,dragonClass,origin:'HTTYD',rarity:'Uncommon',powerTier:2}))),...Object.entries(STARTER_ROSTER).flatMap(([dragonClass,names])=>names.map(species=>({species,dragonClass,origin:'HTTYD Starter',rarity:'Common',powerTier:1}))),...FRANCHISE_DRAGONS,...COLOSSAL_ARCHIVE_SPECIES,...MYTHICAL_SPECIES_ENTRIES,RED_FURY,{species:'Alpha Dragon',dragonClass:'strike',origin:'Creator Original',rarity:'Mythic',powerTier:5,description:'An apex-class supreme dragon with overwhelming stats and Alpha Cataclysm.'}].map(d=>[normalizeDragonName(d.species),d])).values()]);
// Evolved forms are distinct catalog species; base IDs remain stable.
export const ASCENSION_FORMS=Object.freeze(['Ascended','Elder','Primal']);
const CLASS_KEYS=Object.freeze(Object.keys(DRAGON_CLASSES));
const ALPHA_SPECIES=new Set(['Alpha Dragon','Bewilderbeast','Foreverwing']);
function assignCatalogClasses(info){
 const primary=CLASS_KEYS.includes(String(info.dragonClass||'').toLowerCase())?String(info.dragonClass).toLowerCase():CLASS_KEYS[speciesHash(info.species)%CLASS_KEYS.length];
 return Object.freeze({...info,dragonClass:primary,classes:ALPHA_SPECIES.has(info.species)?[primary,'alpha']:[primary]});
}
export const ALPHA_DRAGON_CLASS=Object.freeze({key:'alpha',label:'Alpha',emoji:'👑',specialty:'Dominance, command, and apex power'});
export const ALL_DRAGON_SPECIES=Object.freeze([
 ...BASE_DRAGON_SPECIES.map(assignCatalogClasses),
 ...BASE_DRAGON_SPECIES.flatMap(base=>ASCENSION_FORMS.map((form,index)=>assignCatalogClasses({
  ...base,species:form+' '+base.species,baseSpecies:base.species,evolutionStage:index+1,
  description:form+' evolution of '+base.species+'.',
  powerTier:Math.min(5,base.powerTier+index+1)
 })))
]);
const SPECIES_BY_NAME=new Map(ALL_DRAGON_SPECIES.map((d,i)=>[normalizeDragonName(d.species),{...d,bestiaryId:i+1}]));
const ARCHIVE_BY_NAME=new Map(COLOSSAL_ARCHIVE_SPECIES.map(d=>[normalizeDragonName(d.species),d]));
export const dragonSpeciesInfo = name => SPECIES_BY_NAME.get(normalizeDragonName(name)) || ARCHIVE_BY_NAME.get(normalizeDragonName(name)) || fusionSpeciesInfo(name) || (normalizeDragonName(name)==='redfurry'?SPECIES_BY_NAME.get('redfury'):null);
const CATALOG_SEARCH_ENTRIES=Object.freeze([...ALL_DRAGON_SPECIES,...COLOSSAL_ARCHIVE_SPECIES,...Object.values(FUSION_SPECIES)]);
export function searchDragonCatalog(query,limit=12){
 const q=normalizeDragonName(query);
 if(!q)return [];
 const alias=q==='redfurry'?'redfury':q;
 const exact=CATALOG_SEARCH_ENTRIES.find(d=>normalizeDragonName(d.species)===alias);
 if(exact)return [exact];
 return CATALOG_SEARCH_ENTRIES.filter(d=>normalizeDragonName(d.species).includes(q)).slice(0,Math.max(1,Math.min(30,Number(limit)||12)));
}
export const dragonSpeciesById = id => Number.isSafeInteger(Number(id))&&Number(id)>0?ALL_DRAGON_SPECIES[Number(id)-1]||null:null;
export const evolvedSpeciesName=(base,stage)=>stage>0&&stage<=3?ASCENSION_FORMS[stage-1]+' '+base:base;
export function normalizeDragonName(name) {
  return String(name || '').trim().replace(/^--/, '').replace(/[\s_-]+/g, '').toLowerCase();
}
export function findStarterSpecies(name) {
  const normalized = normalizeDragonName(name);
  if (!normalized) return null;
  for (const [key, dragonClass] of Object.entries(DRAGON_CLASSES)) {
    const species = STARTER_ROSTER[key].find(s => normalizeDragonName(s) === normalized);
    if (species) return { key, species, dragonClass };
  }
  return null;
}
export function createStarter(name) {
  const found = findStarterSpecies(name);
  if (!found) return null;
  const { species, dragonClass: d } = found;
  const metadata = dragonSpeciesInfo(species);
  const profile=dragonProfile(species,found.key),baseStats=combatStats(species,found.key,5,1);
  // Gifted starters begin deliberately fragile regardless of species' adult canon power.
  const stats={...baseStats,maxHp:Math.max(20,Math.min(35,baseStats.maxHp)),attack:Math.max(2,Math.min(6,baseStats.attack)),defense:Math.max(1,Math.min(5,baseStats.defense)),speed:Math.max(2,Math.min(8,baseStats.speed))};
  const dragon={ role:profile.role,combatType:profile.type,id: randomUUID(), species, dragonClass: d.label, element: d.label, emoji: d.emoji, level: 5, xp: 0, hp: stats.maxHp, maxHp: stats.maxHp, attack: stats.attack, defense: stats.defense, speed: stats.speed, armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated, ability: d.ability, rarity: metadata?.rarity || 'Uncommon', powerTier: metadata?.powerTier || 2, origin: 'HTTYD', starterGrowth: true, isStarter: true, tradable: false, acquiredAt: new Date().toISOString() };
  ensurePersonality(dragon);
  return dragon;
}
export function isDragonTradable(dragon, owner) {
  if (!dragon || dragon.isStarter === true || dragon.tradable === false || dragon.starterOrigin || dragon.creatorBound) return false;
  if (owner?.starterDragonId && owner.starterDragonId === dragon.id) return false;
  // Older player profiles may have claimed a starter before the flag existed.
  if (owner?.starterClaimed && !owner.starterDragonId && owner.dragons?.[0]?.id === dragon.id) return false;
  return true;
}
export function describeDragon(d) {
  const metadata = dragonSpeciesInfo(d.species),profile=dragonProfile(d.species,d.dragonClass);
  const xp = dragonXpState(d);
  return [(d.emoji || '🐉') + ' *' + d.species + '*', 'Class: ' + (d.dragonClass || d.element || 'Unknown'), 'Level: ' + xp.level + ' | XP: ' + xp.totalXp.toLocaleString('en-US'), 'Level progress: ' + (xp.maxed ? 'MAX LEVEL' : xp.xp.toLocaleString('en-US') + ' / ' + xp.needed.toLocaleString('en-US') + ' XP (' + xp.toNext.toLocaleString('en-US') + ' to next)'), 'HP: ' + d.hp + '/' + (d.maxHp ?? d.hp), 'Attack: ' + d.attack + ' | Speed: ' + (d.speed ?? 0), 'Armor: ' + (d.armor ?? d.defense ?? 0) + ' | Firepower: ' + (d.firepower ?? 0), 'Shot Limit: ' + (d.shotLimit ?? 0) + ' | Venom: ' + (d.venom ?? 0), 'Jaw Strength: ' + (d.jawStrength ?? 0) + ' | Stealth: ' + (d.stealth ?? 0), 'Ability: ' + (d.ability || 'Class technique'), 'Combat role: ' + profile.label + ' | Type: ' + (d.combatType||profile.type), 'Rarity: ' + (d.rarity || metadata?.rarity || 'Uncommon') + ' | Tier ' + (d.powerTier || metadata?.powerTier || 2) + '/5', d.explorerEstimated ? 'Stats: class-based estimate (Explorer profile not yet measured)' : 'Stats: Explorer profile', personalityLine(d), bondLine(d), bondTraitLine(d), bondSkillLine(d), awakeningLine(d), soulLine(d), d.soulTitle ? '🌟 Evolution: ' + d.soulTitle : '', corruptionLine(d), d.fused ? '🧬 Fusion: ' + (d.fusion?.parents?.map(p=>p.species).join(' + ') || 'Fused dragon') : '', genomeLine(d), mutationLine(d), d.sovereign ? '👑 Sovereign: ' + (d.sovereignTitle || 'Sovereign') + ' (+10% ATK/DEF/SPD)' : '', d.isStarter ? 'Trade status: Non-tradable starter' : ''].filter(Boolean).join('\n');
}
