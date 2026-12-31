// Dragon Sovereigns: the endgame trial for awakened dragons.
// A dragon spends a raid material to face a legendary boss alone in a short simulated battle.
import {randomInt} from 'node:crypto';
import {BOND_MAX,bondSkillFor,awakeningLine} from './bond.js';
import {partyDragon,effectiveDragonStats,ensureCollection,SOVEREIGN_BONUS} from './collection.js';
import {ensureMoves} from './moves.js';
import {colossusMoves} from './colossus-moves.js';
import {damageEstimate,moveAccuracy} from './combat.js';
import {consumeItem,inventoryCount} from './items.js';
import {creditCurrency} from './economy.js';
import {recordReputation} from './reputation.js';
import {awardRiderXp} from './rider-progression.js';
import {recordGuildEvent} from './guild-progression.js';

export {SOVEREIGN_BONUS} from './collection.js';
export const SOVEREIGN_MAX_ROUNDS=12;
export const SOVEREIGN_REWARD_COINS=5000;
export const SOVEREIGN_REWARD_XP=500;
export const SOVEREIGN_MATERIAL_NAMES=Object.freeze({volcanicore:'Volcanic Ore',furycrystal:'Fury Crystal',skyshard:'Sky Shard',oceanheart:'Ocean Heart',ancientscale:'Ancient Scale'});
export const SOVEREIGN_TRIALS=Object.freeze({
 ashen:{id:'ashen',name:'Trial of Ash',icon:'🔥',material:'volcanicore',title:'Ashen Sovereign',description:'Face the heat of the first flame.',boss:{name:'The Ashen Titan',level:60,hp:4000,attack:150,defense:120,speed:60,type:'ember',power:60}},
 tidal:{id:'tidal',name:'Trial of Tides',icon:'🌊',material:'oceanheart',title:'Tidal Sovereign',description:'Stand against the black tide.',boss:{name:'The Abyssal Serpent',level:70,hp:4500,attack:165,defense:130,speed:95,type:'tide',power:65}},
 storm:{id:'storm',name:'Trial of Storms',icon:'⚡',material:'skyshard',title:'Storm Sovereign',description:'Outrun the thunder.',boss:{name:'The Storm Devourer',level:75,hp:5000,attack:175,defense:125,speed:110,type:'storm',power:68}},
 shadow:{id:'shadow',name:'Trial of Shadows',icon:'👑',material:'furycrystal',title:'Shadow Sovereign',description:'Break an empty crown.',boss:{name:'The Hollow King',level:80,hp:5200,attack:180,defense:140,speed:85,type:'shadow',power:70}},
 world:{id:'world',name:'Trial of the World',icon:'🌌',material:'ancienscale',title:'World Sovereign',description:'Face the great destroyer alone.',boss:{name:'The World Eater',level:90,hp:6000,attack:200,defense:160,speed:80,type:'shadow',power:78}}
});
const compact=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');

export function findSovereignTrial(query){
 const key=compact(query);
 if(!key)return null;
 if(Object.hasOwn(SOVEREIGN_TRIALS,key))return SOVEREIGN_TRIALS[key];
 const all=Object.values(SOVEREIGN_TRIALS);
 return all.find(t=>compact(t.name)===key)||all.find(t=>compact(t.name).includes(key)||t.id.includes(key))||null;
}

export function sovereignLine(dragon){
 if(!dragon?.sovereign)return '';
 return '👑 Sovereign: '+(dragon.sovereignTitle||'Sovereign')+' (+'+Math.round(SOVEREIGN_BONUS*100)+'% ATK/DEF/SPD)';
}

export function canAttemptTrial(p,dragon,trial){
 if(!dragon)return {error:'That party slot is empty.'};
 if(dragon.sovereign)return {error:dragon.species+' is already a '+(dragon.sovereignTitle||'Sovereign')+'.'};
 if(!dragon.awakened)return {error:'Sovereign trials need an awakened dragon. Use !awaken first.'};
 if((Number(dragon.level)||0)<100)return {error:'Sovereign trials need dragon level 100.'};
 if((Number(dragon.bond)||0)<BOND_MAX)return {error:'Sovereign trials need Soulbound bond (100/100).'};
 if(inventoryCount(p,trial.material)<=0)return {error:'You need 1 '+trial.material+' ('+(SOVEREIGN_MATERIAL_NAMES[trial.material]||trial.material)+') from raids. Check !bag.'};
 return {ok:true};
}

function strongestMove(attacker,defender,moves){
 let best=null,bestDamage=-1;
 for(const move of moves){
  if(!move)continue;
  const damage=Number(damageEstimate(attacker,defender,move).damage)||0;
  if(damage>bestDamage){best=move;bestDamage=damage;}
 }
 return best;
}

export function attemptSovereignTrial(db,playerId,slot,trialQuery,now=Date.now()){
 const p=db?.players?.[playerId];
 if(!p)return {error:'Register as a rider first.'};
 ensureCollection(p);
 const dragon=partyDragon(p,slot);
 if(!dragon)return {error:'That party slot is empty.'};
 const trial=findSovereignTrial(trialQuery);
 if(!trial)return {error:'Unknown trial. Choose: '+Object.values(SOVEREIGN_TRIALS).map(t=>t.name).join(', ')+'.'};
 const check=canAttemptTrial(p,dragon,trial);
 if(check.error)return {error:check.error};
 ensureMoves(dragon);
 const moves=(colossusMoves(dragon)||dragon.moves||[]).filter(Boolean);
 if(!moves.length)return {error:'This dragon has no usable moves.'};
 if(!consumeItem(p,trial.material))return {error:'You need 1 '+trial.material+' for this trial.'};
 const combatDragon={...effectiveDragonStats(p,dragon)};
 const bossStats={name:trial.boss.name,level:trial.boss.level,attack:trial.boss.attack,defense:trial.boss.defense,speed:trial.boss.speed};
 const bossMove={name:trial.boss.name+' Strike',power:trial.boss.power||60,accuracy:100,type:trial.boss.type||'shadow'};
 let bossHp=trial.boss.hp;const bossMaxHp=bossHp;
 const dragonMaxHp=Math.max(1,Number(combatDragon.maxHp)||Number(dragon.maxHp)||1);
 let dragonHp=dragonMaxHp,damageDealt=0,damageTaken=0,usedSkill=false;
 const log=[];
 for(let round=1;round<=SOVEREIGN_MAX_ROUNDS&&bossHp>0&&dragonHp>0;round++){
  let move=null;
  if(!usedSkill){
   const skill=bondSkillFor(dragon);
   if(skill){move=skill;usedSkill=true;}
  }
  if(!move)move=strongestMove(combatDragon,bossStats,moves);
  if(!move)break;
  const accuracy=moveAccuracy(combatDragon,bossStats,move);
  const hit=randomInt(100)<accuracy;
  const damage=hit?Math.max(0,Math.floor(Number(damageEstimate(combatDragon,bossStats,move).damage)||0)):0;
  bossHp=Math.max(0,bossHp-damage);damageDealt+=damage;
  log.push({round,actor:'dragon',move:move.name,bondSkill:Boolean(move.bondSkill),miss:!hit,damage,bossHp,dragonHp});
  if(bossHp<=0)break;
  const bossAccuracy=moveAccuracy(bossStats,combatDragon,bossMove);
  const bossHit=randomInt(100)<bossAccuracy;
  const counter=bossHit?Math.max(0,Math.floor(Number(damageEstimate(bossStats,combatDragon,bossMove).damage)||0)):0;
  dragonHp=Math.max(0,dragonHp-counter);damageTaken+=counter;
  log.push({round,actor:'boss',move:bossMove.name,miss:!bossHit,damage:counter,bossHp,dragonHp});
 }
 const won=bossHp<=0&&dragonHp>0;
 if(won){
  dragon.sovereign=true;
  dragon.sovereignTitle=trial.title;
  dragon.sovereignAt=new Date(now).toISOString();
  const coins=SOVEREIGN_REWARD_COINS;
  const credited=creditCurrency(p,coins);
  const reputation=recordReputation(p,'sovereignWin');
  const riderXp=awardRiderXp(p,SOVEREIGN_REWARD_XP);
  const guildEvent=recordGuildEvent(db,playerId,'sovereignWin',1,now);
  return {
   won:true,trialId:trial.id,trialName:trial.name,title:trial.title,species:dragon.species,
   material:trial.material,resident:false,coins:credited?.error?0:coins,reputation,riderXp,guildEvent,
   damageDealt,damageTaken,bossHp,bossMaxHp,dragonHp,dragonMaxHp,rounds:log,
   sovereignLine:sovereignLine(dragon),awakeningLine:awakeningLine(dragon)
  };
 }
 dragon.hp=1;
 return {
  won:false,trialId:trial.id,trialName:trial.name,species:dragon.species,material:trial.material,
  damageDealt,damageTaken,bossHp,bossMaxHp,dragonHp,dragonMaxHp,rounds:log,
  message:'The trial was too hard. '+dragon.species+' fell to 1 HP. Heal before you try again.'
 };
}

export function trialLine(trial,p){
 const owned=inventoryCount(p,trial.material);
 return trial.icon+' *'+trial.name+'* — '+trial.title+'\n   Boss: '+trial.boss.name+' (Lv '+trial.boss.level+', '+trial.boss.hp.toLocaleString('en-US')+' HP)\n   Needs: awakened Lv 100, Soulbound bond, 1 '+trial.material+' ('+(SOVEREIGN_MATERIAL_NAMES[trial.material]||trial.material)+') — you have '+owned;
}
