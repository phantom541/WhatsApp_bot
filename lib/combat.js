import {awardColossus} from './colossi.js';
import {awardRiderXp} from './rider-progression.js';
import {recordQuest,recordMoveType} from './quests.js';
import {randomInt} from 'node:crypto';
import {awardXp,winXp,lossXp,xpNeeded,battleXpShare} from './progression.js';
import {activeDragon,hasHealthyPartyMember,effectiveDragonStats,leadCharmMultiplier} from './collection.js';
import {addBond,BOND_GAINS,bondSkillFor} from './bond.js';
import {coinMultiplierForPlayer} from './guild-progression.js';
import {territoryUpgradeLevel} from './territories.js';
import {recordReputation} from './reputation.js';
import {grantRandomArtifact} from './artifacts.js';
import {recordColossusDefeat} from './sea-eyes.js';
import {giveItem,canGiveItem} from './items.js';
import {creditCurrency} from './economy.js';
import {ensureMoves,speciesMoves,spendMovePP,applyMoveEffect} from './moves.js';
import {colossusMoves,isColossusEntity,colossusIdOf} from './colossus-moves.js';
import {dragonProfile,matchup} from './dragon-combat-profile.js';
import {personalitySurge} from './personality.js';
import {awardSoulFragment,soulMoveBonus} from './soul.js';
import {exposeDragon,corruptionModifiers} from './corruption.js';
import {recordEncounterLoss,recordEncounterWin,resolveNemesisWin} from './nemesis.js';
import {calculateAccuracy,calculateDamage,resolveAttack} from './battle-engine.js';
import {touchBattleState,finishBattleState} from './battle-state.js';
const kind=d=>d.combatType||dragonProfile(d.species,d.dragonClass).type;
export function moveAccuracy(attacker,defender,move){return calculateAccuracy(attacker,defender,move)}
export function damageEstimate(attacker,defender,move,boost=1){return calculateDamage(attacker,defender,move,boost,(attackType,defenseType)=>matchup(attackType,defenseType))}
export function previewMove(attacker,defender,move){return {...damageEstimate(attacker,defender,move),accuracy:moveAccuracy(attacker,defender,move)}}
function strike(attacker,defender,move,boost=1){return resolveAttack({attacker,defender,move,boost,resolveMatchup:(attackType,defenseType)=>matchup(attackType,defenseType),variance:2})}
function xpForDefeat(p,d,e){
 const xp=Math.floor(lossXp(e.level)*leadCharmMultiplier(p,d,'wisdomcharm'));
 p.xp=(p.xp||0)+xp;awardRiderXp(p,xp);awardXp(d,battleXpShare(xp));
 return xp;
}
export function enemyTurn(p,e){
 const d=activeDragon(p);
 if(!d)return {lost:!hasHealthyPartyMember(p),needsSwitch:hasHealthyPartyMember(p),damage:0,dragonHp:0};
 const attackMoves=speciesMoves(e).filter(m=>Number(m.power)>0),moves=attackMoves.length?attackMoves:speciesMoves(e),move=moves[randomInt(moves.length)];
 const combatDragon=effectiveDragonStats(p,d);
 const attack={...e,attack:e.attack||5},target={...combatDragon,defense:(combatDragon.defense||0)*(p.defenseBoostTurns>0?1.25:1)};
 const hit=strike(attack,target,move);
 let damage=hit.damage;
 if(p.guardNextHit&&damage>0){damage=Math.max(1,Math.ceil(damage/2));p.guardNextHit=false;}
 if(p.defenseBoostTurns>0)p.defenseBoostTurns--;
 const hpBefore=Number(d.hp)||0;
 d.hp=Math.max(0,hpBefore-damage);
 const survivors=hasHealthyPartyMember(p);
 const state={damage,exhausted:d.hp===0,needsSwitch:d.hp===0&&survivors,move:move.name,miss:hit.miss,effectiveness:hit.effectiveness,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,hpLost:hpBefore-d.hp};
 const legendary=Boolean(e.isAlpha||isColossusEntity(e));
 const soulDrop=d.hp===0&&legendary?awardSoulFragment(p,d,{source:'legendaryFaint',enemy:{species:e.species,dragonClass:e.dragonClass},chance:50}):null;
 if(!survivors){const nemesis=recordEncounterLoss(p,e);const lostXp=xpForDefeat(p,d,e);return {lost:true,...state,xp:lostXp,dragonXpGain:battleXpShare(lostXp),dragonXp:d.xp,dragonLevel:d.level,dragonTotalXp:d.totalXp,soulDrop,nemesis};}
 return {...state,soulDrop};
}
export function useMove(p,slot,db=null,bondSkill=false){
 const e=p.activeEncounter;
 if(!e)return {error:'No active encounter.'};
 if(p.pendingBattleSwitch)return {needsSwitch:true,dragonFainted:true,error:'Your active creature has fainted. Choose a healthy party member with ?swap <slot> before continuing.'};
 const d=activeDragon(p);
 if(!d)return {error:'No healthy active party member. Check your party formation and use ?rest if needed.'};
 ensureMoves(d);
 let m=null;
 if(bondSkill){
  m=bondSkillFor(d);
  if(!m)return {error:'Bond Skill is locked. Reach Soulbound bond (100) with this dragon.'};
  if(p.bondSkillUsedFor===e.id)return {error:'This dragon already used its Bond Skill in this encounter.'};
  p.bondSkillUsedFor=e.id;
 }else{
  const moves=colossusMoves(d)||d.moves;
  m=moves[slot-1];
  if(!m)return {error:'Choose an available move slot.'};
  if(!spendMovePP(m))return {error:'🔋 '+m.name+' is out of PP! Choose another move or use rest to recover.'};
 }
 recordMoveType(p,m.type);
 const combatDragon=effectiveDragonStats(p,d);
 const speed=(Number(combatDragon.speed)||0)*(p.speedBoostTurns>0?1.25:1);
 const faster=speed>=(Number(e.speed)||0);
 let incoming=null;
 if(!faster){
  incoming=enemyTurn(p,e);
  if(incoming.lost){finishBattleState(p.activeBattle,{reason:'party-defeated'});p.activeBattle=null;p.activeEncounter=null;return {lost:true,playerActed:false,move:m.name,damage:0,miss:true,enemy:incoming,enemyName:e.species,enemyHp:e.hp,enemyMaxHp:e.maxHp||e.hp,enemyFirst:true,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined};}
  if(incoming.needsSwitch||d.hp<=0){touchBattleState(p.activeBattle);p.pendingBattleSwitch={encounterId:e.id,createdAt:Date.now()};return {needsSwitch:true,playerActed:false,dragonFainted:true,move:m.name,damage:0,miss:true,enemy:incoming,enemyName:e.species,enemyHp:e.hp,enemyMaxHp:e.maxHp||e.hp,enemyFirst:true,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined};}
 }
 const surge=personalitySurge(d);
 const wildSurge=Boolean(surge&&randomInt(100)<surge.chance);
 const boost=(p.attackBoostTurns>0?1.25:1)*(wildSurge?1+surge.bonus:1)*(1+soulMoveBonus(d,m.type));
 const moveBoost=(p.fireBoostTurns>0&&m.type==='ember'?1.15:1)*(p.waterBoostTurns>0&&m.type==='tide'?1.15:1);
 const focusBonus=p.focusBoostTurns>0?1.08:1;
 const hit=strike(combatDragon,e,m,boost*moveBoost*focusBonus);
 const corrupt=corruptionModifiers(d);
 const corruptionBacklash=Boolean(hit.damage>0&&corrupt.backlashChance>0&&randomInt(100)<Math.round(corrupt.backlashChance*100));
 if(corruptionBacklash){const backlash=Math.max(1,Math.ceil((Number(d.maxHp)||1)*0.05));d.hp=Math.max(1,Number(d.hp)-backlash);}
 for(const key of ['attackBoostTurns','speedBoostTurns','fireBoostTurns','waterBoostTurns','focusBoostTurns'])if(p[key]>0)p[key]--;
 const statusEffect=!hit.miss&&m.effect?applyMoveEffect(p,d,m):null;
 if(e.hp===0){
  finishBattleState(p.activeBattle,{reason:'victory'});p.activeBattle=null;
  const lucky=Boolean(e.lucky),luckyMultiplier=lucky?2:1;
  const guildMult=db?coinMultiplierForPlayer(db,p):1;
  const xp=Math.floor(winXp(e.level)*leadCharmMultiplier(p,d,'wisdomcharm'))*luckyMultiplier,coins=Math.max(1,Math.floor(Math.max(1,Math.floor((10+e.level*5)/100))*luckyMultiplier*guildMult)),levelBefore=d.level;
  p.xp=(p.xp||0)+xp;const coinCredit=creditCurrency(p,coins);if(coinCredit.error)throw new Error(coinCredit.error);
  const dragonXpGain=battleXpShare(xp);
  const riderProgress=awardRiderXp(p,xp),milestones=awardXp(d,dragonXpGain),levelUps=d.level-levelBefore;
  const colossus=isColossusEntity(e),beastId=colossus?colossusIdOf(e):null,beast=colossus?{...e,colossusId:beastId}:e;
  const colossusLocation=colossus?awardColossus(p,beast):null;
  const eyeProgress=colossus?recordColossusDefeat(p,beast):null;
  const colossusReward=colossus?{coins:500,item:({lycagon:'shadowstone',wethermon:'ancientscale',ctarnidd:'oceanheart',siegwurm:'skyshard',goldhuneenay:'volcanicore',orchestra:'dragonpearl',death:'furycrystal'})[beastId]||'ancientscale'}:null;
  if(colossusReward){const rewardItems=[[colossusReward.item,1],['xpmanual',2]];if(rewardItems.some(([item,quantity])=>!canGiveItem(p,item,quantity)))throw new Error('Colossus reward inventory is invalid; reward transaction cancelled.');const rewardCredit=creditCurrency(p,colossusReward.coins);if(rewardCredit.error)throw new Error(rewardCredit.error);for(const [item,quantity] of rewardItems)if(!giveItem(p,item,quantity))throw new Error('Colossus item reward failed; reward transaction cancelled.');}
  p.pendingRecruit=null;p.pendingCapture=colossus?null:{...e};p.engagement||={};p.engagement.wins=(p.engagement.wins||0)+1;
  recordQuest(p,'win');const strongWin=Number(d.maxHp)>0&&Number(d.hp)/Number(d.maxHp)>=0.5;if(strongWin)recordQuest(p,'strongwin');
  const sanctuaryLevel=db?territoryUpgradeLevel(db,p.guildId,p.region,'dragonSanctuary'):0;
  const sanctuaryHeal=sanctuaryLevel?Math.max(1,Math.round((Number(d.maxHp)||0)*0.03*sanctuaryLevel)):0;
  if(sanctuaryHeal)d.hp=Math.min(Number(d.maxHp)||d.hp,(Number(d.hp)||0)+sanctuaryHeal);
  p.activeEncounter=null;delete p.pendingBattleSwitch;
  const bond=addBond(d,BOND_GAINS.wild);
  const reputation=recordReputation(p,colossus?'colossus':'wildWin');
  if(strongWin)reputation.push(...recordReputation(p,'strongWin'));
  const artifact=colossus?grantRandomArtifact(p,{chance:50}):null;
  const soulDrop=awardSoulFragment(p,d,{source:colossus?'colossus':e.isAlpha?'alpha':'wild',enemy:{species:e.species,dragonClass:e.dragonClass},chance:colossus||e.isAlpha?100:4});
  const corruption=colossus||e.isAlpha?exposeDragon(d,10):null;
  const fusionCore=colossus&&canGiveItem(p,'fusioncore',1)&&giveItem(p,'fusioncore',1)?{id:'fusioncore',name:'Fusion Core'}:null;
  const voidCrystal=['corrupted','embraced','stabilized'].includes(d.corruptionStage)&&randomInt(100)<15&&canGiveItem(p,'voidcrystal',1)&&giveItem(p,'voidcrystal',1)?{id:'voidcrystal',name:'Void Crystal'}:null;
  const nemesisOutcome=e.nemesisId?resolveNemesisWin(p):null;
  const nemesisAppeared=e.nemesisId?null:recordEncounterWin(p,e);
  if(nemesisOutcome?.coins)creditCurrency(p,nemesisOutcome.coins);
  return {won:true,playerActed:true,sanctuaryHeal,bond,reputation,artifact,bondSkill:bondSkill?m.name:undefined,statusEffect:statusEffect||undefined,damage:hit.damage,miss:hit.miss,move:m.name,moveDescription:m.description||'',accuracy:hit.accuracy,effectiveness:hit.effectiveness,enemyFirst:!faster,enemy:incoming,enemyName:e.species,enemyHp:0,enemyMaxHp:e.maxHp||e.hp,xp,coins:coins+(nemesisOutcome?.coins||0),lucky,milestones,levelUps,dragonLevel:d.level,dragonXp:d.xp,dragonXpGain,dragonTotalXp:d.totalXp,dragonXpToNext:Math.max(0,xpNeeded(d.level)-d.xp),species:e.species,riderProgress,colossusLocation,eyeProgress,colossusReward,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined,soulDrop,corruption,fusionCore,voidCrystal,nemesisOutcome,nemesisAppeared,wildSurge:wildSurge||undefined,corruptionBacklash:corruptionBacklash||undefined};
 }
 if(faster)incoming=enemyTurn(p,e);
 if(incoming?.lost){finishBattleState(p.activeBattle,{reason:'party-defeated'});p.activeBattle=null;p.activeEncounter=null;return {lost:true,playerActed:true,move:m.name,damage:hit.damage,miss:hit.miss,accuracy:hit.accuracy,effectiveness:hit.effectiveness,enemy:incoming,enemyName:e.species,enemyHp:e.hp,enemyMaxHp:e.maxHp||e.hp,enemyFirst:!faster,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined};}
 if(incoming?.exhausted||incoming?.needsSwitch||d.hp<=0){
  touchBattleState(p.activeBattle);p.pendingBattleSwitch={encounterId:e.id,createdAt:Date.now()};
  return {needsSwitch:true,playerActed:true,dragonFainted:true,damage:hit.damage,miss:hit.miss,accuracy:hit.accuracy,effectiveness:hit.effectiveness,enemy:incoming,enemyName:e.species,enemyHp:e.hp,enemyMaxHp:e.maxHp||e.hp,move:m.name,enemyFirst:!faster,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined};}
 touchBattleState(p.activeBattle);
 return {playerActed:true,statusEffect:statusEffect||undefined,damage:hit.damage,miss:hit.miss,accuracy:hit.accuracy,effectiveness:hit.effectiveness,enemy:incoming,enemyName:e.species,enemyHp:e.hp,enemyMaxHp:e.maxHp||e.hp,move:m.name,moveDescription:m.description||'',enemyFirst:!faster,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp,ppRemaining:m.pp,bondSkill:bondSkill?m.name:undefined};
}
