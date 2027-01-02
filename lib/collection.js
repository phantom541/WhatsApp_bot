import {combatStats,dragonProfile,strongestMythicalStats} from './dragon-combat-profile.js';
import {bondMultiplier,traitBonuses,AWAKENED_BONUS} from './bond.js';
import {artifactBonuses} from './artifacts.js';
import {mutationBonuses} from './genome.js';
import {personalityStatMultipliers,personalityAccuracyBonus} from './personality.js';
import {soulStatBonuses} from './soul.js';
import {corruptionModifiers} from './corruption.js';
export const PARTY_LIMIT=6;
export const SOVEREIGN_BONUS=0.10;
export const LEAD_CHARM_BONUS=0.30;
const CHARM_STATS={powercharm:'attack',guardcharm:'defense',swiftcharm:'speed'};
const GUILD_DRAGON_MULTIPLIERS=Object.freeze({'Voidark':0.35,'Voltharion':0.35,'Aetherion Omega':0.5});

function ensureGuildDragonStats(d){
 const multiplier=GUILD_DRAGON_MULTIPLIERS[d.species];
 if(!d.guildDragon||!multiplier||d.guildStatsVersion===2)return;
 const base=strongestMythicalStats(100,5),oldMax=Number(d.maxHp)>0?Number(d.maxHp):Number(d.hp)||base.maxHp;
 const hpRatio=Math.max(0,Math.min(1,(Number(d.hp)||0)/oldMax));
 const maxHp=Math.round(base.maxHp*multiplier);
 d.maxHp=maxHp;d.hp=Math.max(0,Math.min(maxHp,Math.round(maxHp*hpRatio)));
 d.attack=Math.round(base.attack*multiplier);
 d.defense=Math.round(base.defense*multiplier);
 d.speed=Math.round(base.speed*multiplier);
 d.crit=Math.round(10*multiplier);
 d.powerLevel=d.maxHp+d.attack*2+d.defense*2+d.speed*2+d.crit*10+(Array.isArray(d.moves)?d.moves.reduce((sum,move)=>sum+(Number(move?.power)||0),0):0);
 const movePowers=d.guildTier==='TS'?[1400,1700,2000,2400]:[1200,1400,1600,1800];
 if(Array.isArray(d.moves))d.moves.slice(0,4).forEach((move,index)=>{if(move&&typeof move==='object')move.power=movePowers[index];});
 d.guildMultiplier=multiplier;d.guildStatsVersion=2;
}

function normalizeCharms(p, dragons) {
 if(Array.isArray(p.charms)){
  const counts={};
  for(const id of p.charms)if(typeof id==='string'&&id)counts[id]=(counts[id]||0)+1;
  p.charms=counts;
 }else if(!p.charms||typeof p.charms!=='object')p.charms={};
 // Older saves attached charms to individual dragons. Move those charms to the rider permanently.
 for(const d of Array.isArray(dragons)?dragons:[]){
  if(!d||typeof d!=='object'||Array.isArray(d))continue;
  if(typeof d.equippedCharm==='string'&&d.equippedCharm){
   const key=d.equippedCharm;
   p.charms[key]=(Number(p.charms[key])||0)+1;
   delete d.equippedCharm;
  }
 }
}

const idOf=value=>{
 if(value&&typeof value==='object')return value.id??value.dragonId??value.creatureId??null;
 return value??null;
};

export function ensureCollection(p) {
 if (!Array.isArray(p.dragons)) p.dragons=[];
 normalizeCharms(p,p.dragons);
 for(const d of p.dragons){
  if(!d||typeof d!=='object'||Array.isArray(d))continue;
  ensureGuildDragonStats(d);
  if(d.species==='Red Fury'){
   const stats=combatStats('Red Fury',d.dragonClass||'strike',d.level,d.powerTier||5);
   const oldMax=Number(d.maxHp)>0?Number(d.maxHp):stats.maxHp;
   const ratio=Math.max(0,Math.min(1,(Number(d.hp)||0)/oldMax));
   d.maxHp=stats.maxHp;
   d.hp=Math.max(0,Math.min(d.maxHp,Math.round(d.maxHp*ratio)));
   d.attack=stats.attack;
   d.defense=stats.defense;
   d.speed=stats.speed;
   d.role='apex';d.combatType='storm';
  }
 }
 const validIds=new Set(p.dragons.filter(d=>d&&d.id!=null).map(d=>String(d.id)));
 if (!Array.isArray(p.party)) p.party=p.dragons.slice(0,PARTY_LIMIT).map(d=>d?.id).filter(id=>id!=null);
 else {
  const seen=new Set();
  p.party=p.party.map(idOf).filter(id=>{
   if(id==null)return false;
   const key=String(id);
   if(!validIds.has(key)||seen.has(key))return false;
   seen.add(key);
   return true;
  }).slice(0,PARTY_LIMIT);
 }
 if (!Array.isArray(p.den)) p.den=p.dragons.filter(d=>d&&typeof d==='object'&&!Array.isArray(d)&&d.id!=null&&!p.party.some(id=>String(id)===String(d.id))).map(d=>d.id);
 else {
  const seen=new Set(p.party.map(id=>String(id)));
  p.den=p.den.map(idOf).filter(id=>{
   if(id==null)return false;
   const key=String(id);
   if(!validIds.has(key)||seen.has(key))return false;
   seen.add(key);
   return true;
  });
  for(const d of p.dragons){
   if(!d||typeof d!=='object'||Array.isArray(d)||d.id==null)continue;
   const key=String(d.id);
   if(seen.has(key))continue;
   p.den.push(d.id);seen.add(key);
  }
 }
}

export function partyDragon(p,slot) {
 ensureCollection(p);
 if(!Number.isInteger(slot)||slot<1||slot>PARTY_LIMIT)return null;
 const id=p.party[slot-1];
 if(id==null)return null;
 return p.dragons.find(d=>d&&typeof d==='object'&&!Array.isArray(d)&&String(d.id)===String(id))||null;
}

export function addDragon(p,d,choice='auto') {
 if(!p||typeof p!=='object'||Array.isArray(p))throw new TypeError('A valid player collection is required.');
 if(!d||typeof d!=='object'||Array.isArray(d)||d.id==null||String(d.id).trim()===''||typeof d.species!=='string'||!d.species.trim()){
  throw new TypeError('A creature must have a non-empty ID and species name.');
 }
 ensureCollection(p);
 const id=String(d.id);
 if(p.dragons.some(existing=>existing&&String(existing.id)===id))throw new Error('Duplicate creature ID: '+id);
 const destination=choice==='den'||p.party.length>=PARTY_LIMIT?'den':'party';
 p.dragons.push(d);
 p[destination].push(d.id);
 return destination;
}
export function setBattleLead(p) {
 ensureCollection(p);
 const lead=partyDragon(p,1);
 if(!lead||!(Number(lead.hp)>0)){delete p.activeDragonId;return null;}
 p.activeDragonId=lead.id;
 return lead;
}

/**
 * Promote a healthy party member to position one.
 * Used in a dungeon lobby so the next floor starts with the selected lead.
 */
export function promotePartyMemberToLead(p,slot) {
 ensureCollection(p);
 if(!Number.isInteger(slot)||slot<1||slot>p.party.length||slot>PARTY_LIMIT)return null;
 const selected=partyDragon(p,slot);
 if(!selected||!(Number(selected.hp)>0))return null;
 const [id]=p.party.splice(slot-1,1);
 p.party.unshift(id);
 return setBattleLead(p);
}
export function activeDragon(p) {
 ensureCollection(p);
 const selected=p.dragons.find(d=>d&&typeof d==='object'&&!Array.isArray(d)&&String(d.id)===String(p.activeDragonId)&&p.party.some(id=>String(id)===String(d.id)));
 if(selected)return Number(selected.hp)>0?selected:null;
 const fallback=p.dragons.find(d=>d&&typeof d==='object'&&!Array.isArray(d)&&p.party.some(id=>String(id)===String(d.id))&&Number(d.hp)>0);
 if(fallback)p.activeDragonId=fallback.id;
 else delete p.activeDragonId;
 return fallback;
}
export function charmCount(p,charmId) {
 ensureCollection(p);
 return Math.max(0,Math.floor(Number(p.charms?.[charmId])||0));
}
export function hasLeadCharm(p,d,charmId) {
 ensureCollection(p);
 const lead=partyDragon(p,1);
 return Boolean(lead&&d&&String(lead.id)===String(d.id)&&(Number(p.charms?.[charmId])||0)>0);
}
export function leadCharmMultiplier(p,d,charmId) {
 if(!hasLeadCharm(p,d,charmId))return 1;
 return 1+LEAD_CHARM_BONUS*charmCount(p,charmId);
}
// Charms belong to the rider. They boost whatever creature (dragon or Colossus) is in party position 1.
// Bond tiers and equipped artifacts boost every creature the rider owns.
export function effectiveDragonStats(p,d) {
 if(!d)return d;
 ensureCollection(p);
 const lead=partyDragon(p,1),isLead=Boolean(lead&&String(lead.id)===String(d.id));
 const bond=bondMultiplier(d),artifact=artifactBonuses(p),trait=traitBonuses(d),mutation=mutationBonuses(d),awakened=d.awakened?1+AWAKENED_BONUS:1,sovereign=d.sovereign?1+SOVEREIGN_BONUS:1;
 const personality=personalityStatMultipliers(d),soul=soulStatBonuses(d),corruption=corruptionModifiers(d),accuracyBonus=personalityAccuracyBonus(d);
 let boosted=null;
 for(const stat of ['attack','defense','speed']){
  let multiplier=bond*(1+(Number(artifact[stat])||0))*(1+(Number(trait[stat])||0))*(1+(Number(mutation[stat])||0))*awakened*sovereign*(Number(personality[stat])||1)*(1+(Number(soul[stat])||0))*(1+(Number(corruption[stat])||0));
  if(isLead){
   for(const [charm,charmStat] of Object.entries(CHARM_STATS)){
    if(charmStat!==stat)continue;
    const count=Math.max(0,Math.floor(Number(p.charms?.[charm])||0));
    if(count)multiplier*=1+LEAD_CHARM_BONUS*count;
   }
  }
  if(multiplier===1)continue;
  boosted||={...d};
  boosted[stat]=Math.round((Number(d[stat])||0)*multiplier*100)/100;
 }
 if(accuracyBonus){(boosted||={...d}).accuracyBonus=accuracyBonus;}
 return boosted||d;
}
export function hasHealthyPartyMember(p) {
 ensureCollection(p);
 return p.dragons.some(d=>d&&typeof d==='object'&&!Array.isArray(d)&&p.party.some(id=>String(id)===String(d.id))&&Number(d.hp)>0);
}


/**
 * Select a healthy party member as the active dungeon fighter.
 * This is the single validated handoff used when a dungeon member faints.
 */
export function resumeDungeonWithPartyMember(p,slot) {
 ensureCollection(p);
 if(!p?.dungeonBattle)return {error:'There is no active dungeon battle to resume.'};
 const selected=partyDragon(p,slot);
 if(!selected||!(Number(selected.hp)>0))return {error:'That party slot has no healthy dragon or Colossus. Choose another slot.'};
 p.activeDragonId=selected.id;
 const active=activeDragon(p);
 if(!active||String(active.id)!==String(selected.id)){
  return {error:'The selected party member could not be set as the active fighter. Choose another healthy slot.'};
 }
 delete p.pendingBattleSwitch;
 return {dragon:active};
}
