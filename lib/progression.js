import {dragonProfile} from './dragon-combat-profile.js';
import {ensureMoves,refreshMovesAfterEvolution,movesAtLevel} from './moves.js';
import {colossusMoves} from './colossus-moves.js';
import {dragonSpeciesInfo,evolvedSpeciesName} from './dragons.js';

const AUTO_ASCENSION_LEVELS=[10,30,60];
function autoAscend(dragon){
  const info=dragonSpeciesInfo(dragon.species);
  const stage=dragon.evolutionStage??info?.evolutionStage??0;
  if(stage>=3||!AUTO_ASCENSION_LEVELS.includes(dragon.level)||dragon.level<AUTO_ASCENSION_LEVELS[stage])return null;
  const base=dragon.baseSpecies||info?.baseSpecies||dragon.species;
  dragon.baseSpecies=base;
  dragon.evolutionStage=stage+1;
  dragon.species=evolvedSpeciesName(base,dragon.evolutionStage);
  const form=dragonSpeciesInfo(dragon.species);
  if(form){dragon.rarity=form.rarity;dragon.powerTier=form.powerTier;}
  refreshMovesAfterEvolution(dragon);
  dragon.maxHp=(dragon.maxHp||dragon.hp)+15;
  dragon.hp=Math.min(dragon.maxHp,dragon.hp+15);
  dragon.attack=(dragon.attack||0)+3;
  dragon.defense=(dragon.defense||0)+2;
  dragon.speed=(dragon.speed||0)+1;
  return dragon.species;
}
export const MAX_LEVEL = 100;
export const MOVE_LEVELS = [10,20,30,40,50,60,70,80,90,100];
export const xpNeeded = level => Math.max(30, 20 + Math.floor(level) * 10);
export const winXp = level => Math.max(40, Math.floor(level) * 12);
export const lossXp = level => Math.max(5, Math.floor(winXp(level) / 4));
// One shared view of dragon XP so battle cards, !party and !dragon show the same numbers.
export function dragonXpState(dragon){
 const level=Math.max(1,Math.min(MAX_LEVEL,Math.floor(Number(dragon?.level)||1)));
 const rawXp=Number(dragon?.xp);
 const xp=Number.isFinite(rawXp)?Math.max(0,Math.floor(rawXp)):0;
 const maxed=level>=MAX_LEVEL;
 const needed=Math.max(0,xpNeeded(level));
 const storedTotal=Number(dragon?.totalXp);
 const totalXp=Math.max(xp,Number.isFinite(storedTotal)?Math.max(0,Math.floor(storedTotal)):0);
 return {level,xp,needed,toNext:maxed?0:Math.max(0,needed-xp),totalXp,maxed};
}
// The winning creature receives half of the battle XP. This share is silent.
export const battleXpShare = amount => Math.max(0, Math.floor((Number(amount) || 0) * 0.5));
export function awardXp(dragon, amount) {
  if (!dragon || typeof dragon !== 'object' || !Number.isFinite(amount) || amount <= 0) return [];
  const gained = Math.floor(amount);
  if (gained <= 0) return [];
  const storedXp = Number(dragon.xp);
  dragon.xp = Number.isFinite(storedXp) ? Math.max(0, Math.floor(storedXp)) : 0;
  const storedTotal = Number(dragon.totalXp);
  dragon.totalXp = (Number.isFinite(storedTotal) ? Math.max(0, Math.floor(storedTotal)) : dragon.xp) + gained;
  const storedLevel = Number(dragon.level);
  dragon.level = Number.isFinite(storedLevel) ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(storedLevel))) : 1;
  dragon.xp += gained;
  const levels = [];
  while (dragon.level < MAX_LEVEL && dragon.xp >= xpNeeded(dragon.level)) {
    dragon.xp -= xpNeeded(dragon.level);
    dragon.level++;
    autoAscend(dragon);
    const role=dragonProfile(dragon.baseSpecies||dragon.species,dragon.dragonClass).modifiers;
    const starter=dragon.starterGrowth===true;
    const hpBase=starter?(dragon.level>=50?12:dragon.level>=20?10:8):8;
    const hpGain=Math.max(2,Math.round(hpBase*role.hp));
    dragon.maxHp=(dragon.maxHp||dragon.hp)+hpGain;
    dragon.hp=Math.min(dragon.maxHp,dragon.hp+hpGain);
    // Cumulative rounded growth preserves fractions for very slow or defensive species.
    const growthAt=(factor,lv)=>Math.round((lv-1)*factor);
    dragon.attack=(dragon.attack||1)+Math.max(0,growthAt((starter?2.5:2)*role.atk,dragon.level+1)-growthAt((starter?2.5:2)*role.atk,dragon.level));
    dragon.defense=(dragon.defense||1)+Math.max(0,growthAt((starter?1.35:1.15)*role.def,dragon.level+1)-growthAt((starter?1.35:1.15)*role.def,dragon.level));
    dragon.speed=(dragon.speed||1)+Math.max(0,growthAt(0.62*role.spd,dragon.level+1)-growthAt(0.62*role.spd,dragon.level));
    const milestone=MOVE_LEVELS.includes(dragon.level);
    if (!colossusMoves(dragon)) {
      const scheduled=movesAtLevel(dragon,dragon.level);
      if(milestone||scheduled.length)levels.push(dragon.level);
      ensureMoves(dragon);
      const equipped=new Set((dragon.moves||[]).map(move=>move.name));
      const lost=new Set(dragon.lostMoves||[]);
      const reserved=new Set([dragon.pendingMoveLearn?.move?.name,...(dragon.pendingMoveQueue||[]).map(item=>item.move?.name)].filter(Boolean));
      for(const entry of scheduled){
        if(equipped.has(entry.name)||lost.has(entry.name)||reserved.has(entry.name))continue;
        const unlocked={move:{...entry.move},unlockedAt:dragon.level};
        if(dragon.pendingMoveLearn)(dragon.pendingMoveQueue||=[]).push(unlocked);
        else dragon.pendingMoveLearn={...unlocked,token:String(dragon.id||dragon.species)+':'+dragon.level+':'+Date.now()};
        reserved.add(entry.name);
      }
    } else if(milestone)levels.push(dragon.level);
  }
  if (dragon.level >= MAX_LEVEL) dragon.xp = 0;
  return levels;
}
