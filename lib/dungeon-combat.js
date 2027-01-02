import {territoryUpgradeLevel,dungeonRegionKey} from './territories.js';
import {ensureMoves,spendMovePP,applyMoveEffect} from './moves.js';
import {colossusMoves,isColossusEntity} from './colossus-moves.js';
import {MONSTER_MOVES} from './dungeon-monster-moves.js';
import {randomInt} from 'node:crypto';
import {DUNGEONS} from './dungeons.js';
import {activeDragon,hasHealthyPartyMember,effectiveDragonStats,leadCharmMultiplier} from './collection.js';
import {resolveAttack} from './battle-engine.js';
import {matchup} from './dragon-combat-profile.js';
import {awardXp,winXp,battleXpShare} from './progression.js';
import {awardRiderXp} from './rider-progression.js';
import {recordQuest,recordMoveType} from './quests.js';
import {giveItem,canGiveItem} from './items.js';
import {creditCurrency} from './economy.js';
import {touchBattleState,finishBattleState} from './battle-state.js';
import {addBond,BOND_GAINS} from './bond.js';
import {recordReputation} from './reputation.js';
import {grantRandomArtifact} from './artifacts.js';
import {awardSoulFragment} from './soul.js';
import {exposeDragon} from './corruption.js';
export const BESTIARY={
 "blue":{mobs:["Tidal Serpent","Frost Golem","Aqua Wyvern","Abyssal Jelly","Storm Shark","Rimeback Crab","Glacier Manta","Drowned Sentinel","Icefang Leviathan","Sleet Harpy","Polar Ravager","Deepcurrent Hydra","Frostveil Stalker","Riftwater Colossus"],boss:"Glacior the Frozen Warden"},
 "orange":{mobs:["Lava Behemoth","Flame Wolf","Magma Brute","Ember Hawk","Scorch Hound","Ashen Basilisk","Cinderwing Drake","Obsidian Mauler","Pyre Stalker","Blistering Ogre","Magma Seraph","Furnace Devourer","Caldera Wyrm","Solar Ash Titan"],boss:"Ignarok the Flame Tyrant"},
 "red":{mobs:["Crimson Lizard","Blood Hound","Blazing Wraith","Hell Spitter","Inferno Troll","Scarlet Ravager","Bloodfang Raptor","Warfire Gargoyle","Crimson Butcher","Ashblood Minotaur","Rageborn Hydra","Flameblood Reaver","Dreadfire Chimera","Red Maw Behemoth"],boss:"Varkhaz the Crimson Sovereign"},
 "purple":{mobs:["Shadow Wraith","Crystal Beast","Venom Serpent","Spectral Mage","Void Spider","Mirage Stalker","Amethyst Golem","Hexwing Harpy","Dream Eater","Phantom Duelist","Prismfang Drake","Venomous Oracle","Illusion Devourer","Veilbreaker Titan"],boss:"Nyxara Queen of Illusions"},
 "black":{mobs:["Bone Hound","Death Knight","Shadow Crawler","Void Reaper","Nightmare Chimera","Graveborn Ogre","Duskfang Stalker","Soulchain Warden","Blackened Gargoyle","Crypt Hydra","Abyssal Executioner","Doomshade Lich","Ebonfang Behemoth","Night Terror Colossus"],boss:"Morvath Lord of the Abyss"},
 "purple-black":{mobs:["Void Drake","Chaos Golem","Rift Wraith","Torment Hound","Astral Crawler","Eclipse Stalker","Riftborn Knight","Chaoswing Serpent","Starless Devourer","Fracture Titan","Dreadnova Harpy","Dimensional Hydra","Oblivion Reaver","Eclipse Maw"],boss:"Xal'thor the Eclipse Emperor"},
 "green":{mobs:["Thornback Wolf","Moss Golem","Briar Serpent","Wildroot Sprite","Canopy Raptor","Venomleaf Stalker","Ironbark Troll","Bloomfang Panther","Sporebound Horror","Ancient Vine Hydra","Thorn Crown Knight","Rotwood Chimera","Emerald Ravager","Worldroot Behemoth"],boss:"Verdant Sovereign"},
 "silver":{mobs:["Frostgrave Knight","Moonlit Wraith","Silverfang Hound","Glacial Archer","Spectral Lynx","Shardplate Golem","Winter Revenant","Pale Moon Serpent","Frozen Soul Mage","Crystal Reaper","Starfrost Drake","Ghoststeel Guardian","Moonshadow Hydra","Silver Tomb Titan"],boss:"Glacier Executioner"},
 "gold":{mobs:["Gilded Scarab","Sunstone Golem","Relic Guardian","Goldmane Lion","Radiant Harpy","Coinfire Imp","Crownblade Knight","Vault Serpent","Solar Sentinel","Treasure Mimic","Auric Drake","Golden Oracle","Kingdom Devourer","Crownfall Titan"],boss:"Throne of Avarice"},
 "teal":{mobs:["Reef Stalker","Tidecrusher Crab","Stormfin Wyvern","Pressure Wraith","Coral Golem","Maelstrom Eel","Deepsea Ravager","Sapphire Jelly","Riptide Harpy","Trench Leviathan","Tempest Oracle","Abyss Current Hydra","Seaquake Behemoth","Tidal Crown Titan"],boss:"Tideborn Ascendant"},
 "crimson":{mobs:["Blackblood Hound","Crimson Shade","Ashen Blood Knight","Ruinfang Serpent","Darkfire Golem","Bloodstorm Harpy","Rift Butcher","Scarlet Doom Wraith","Nightflame Drake","Sanguine Hydra","Crimson Void Reaper","Hellshade Chimera","Blood Eclipse Titan","Final Rift Devourer"],boss:"Crimson Dreadwyrm"},
 "white":{mobs:["Pale Wolf","Ivory Golem","Frostlight Sprite","Whitewing Harpy","Snowbound Knight","Crystal Lynx","Dawn Revenant","Glacier Archer","Holy Shard Beast","Winter Oracle","Frost Seraph","Pale Moon Hydra","Ivory Ravager","Whiteout Titan"],boss:"The Pale Arbiter"},
 "azure":{mobs:["Spark Hound","Thunder Beetle","Cloud Drake","Static Wraith","Storm Crow","Lightning Golem","Tempest Wolf","Charged Serpent","Skybreaker Knight","Thunder Harpy","Storm Oracle","Volt Hydra","Lightning Reaver","Skyfall Titan"],boss:"Abyssal Hexarch"},
 "bronze":{mobs:["Bronze Beetle","Rust Wolf","Ancient Soldier","Shield Golem","Arena Hound","Bronze Drake","Warforged Scout","Ironclad Ogre","Relic Spearman","Dust Knight","Bronze Colossus","Ancient Hydra","War Titan","Arena Devourer"],boss:"Sunforged Warden"},
 "rose":{mobs:["Thorn Sprite","Rosefang Wolf","Petal Wraith","Briar Golem","Cursed Butterfly","Bloom Stalker","Thorn Knight","Poison Rose Serpent","Garden Revenant","Petal Harpy","Briar Hydra","Bloodrose Beast","Cursed Bloom Titan","Thorn Queen Guard"],boss:"Roseblood Sovereign"}
};
export function dungeonCounterDamage(enemy,move,defense,isColossus=false,special=false){
 const attackScale=isColossus?0.34:0.62,defenseScale=isColossus?0.14:0.22;
 const normal=Math.max(5,Math.round((Number(enemy.attack)||0)*attackScale+(Number(move?.[1])||Number(enemy.level)*0.25)*0.7-(Number(defense)||0)*defenseScale));
 return special?Math.max(normal,Math.round((Number(enemy.attack)||0)*(isColossus?0.72:1.05)+(Number(enemy.level)||0)*2.2-(Number(defense)||0)*(isColossus?0.12:0.18))):normal;
}
export const BOSS_SPECIALS=Object.freeze({
 blue:{name:"Glacial Cataclysm",description:"The Frozen Warden unleashes a crushing storm of absolute frost across the arena."},
 orange:{name:"Inferno Core Detonation",description:"The Flame Tyrant ruptures its volcanic core and floods the arena with searing force."},
 red:{name:"Crimson Sovereign's Wrath",description:"The Crimson Sovereign gathers its bloodfire aura into a devastating counterstrike."},
 purple:{name:"Mirage Worldbreak",description:"The Illusion Queen fractures the arena into a lethal storm of shifting realities."},
 black:{name:"Abyssal Judgment",description:"The Lord of the Abyss calls the void itself down upon its challenger."},
 "purple-black":{name:"Eclipse Collapse",description:"The Eclipse Emperor tears open a dimensional collapse and releases its full force."},
 green:{name:"Worldroot Extinction",description:"The Sovereign tears open the ancient root network and crushes the arena beneath a living cataclysm."},
 silver:{name:"Absolute Winter",description:"The Executioner calls down a killing frost that freezes the battlefield around its target."},
 gold:{name:"Imperial Bankruptcy",description:"The monarch detonates its hoard into a devastating storm of relic energy."},
 teal:{name:"Abyssal Pressure Collapse",description:"The Ascendant compresses the entire tide into a crushing deep-sea impact."},
 crimson:{name:"Bloodstar Annihilation",description:"The Dreadwyrm ignites its crimson aura and unleashes a catastrophic bloodfire counter."},
 white:{name:"Pale Verdict",description:"The Arbiter delivers a radiant frost judgment that strikes with overwhelming force."},
 azure:{name:"Hexarch's Null Tempest",description:"The Hexarch folds storm and void energy into a single destructive blast."},
 bronze:{name:"Solar Arsenal Protocol",description:"The Warden activates its ancient armaments for a devastating golden barrage."},
 rose:{name:"Eternal Thorn Dominion",description:"The Sovereign awakens the cursed garden and releases a lethal bloom of thorn energy."}
});
export const BOSS_MOVES=Object.freeze({
 blue:[["Glacial Verdict",420,100],["Frostwarden Breaker",360,95],["Frozen Abyss",300,90],["Whiteout Collapse",260,85],["Moonsteel Ruin",220,80],["Last Winter",190,75]],
 orange:[["Inferno Decree",430,100],["Magma Crown",370,95],["Solar Furnace",310,90],["Caldera Break",270,85],["Ashen Dominion",230,80],["Final Eruption",200,75]],
 red:[["Crimson Execution",440,100],["Bloodfire Rupture",380,95],["Scarlet Cataclysm",320,90],["Hellstorm Rend",280,85],["Dreadfang Collapse",240,80],["Sovereign's End",210,75]],
 purple:[["Mirage Obliteration",450,100],["Phantom Crown",390,95],["Prismfall",330,90],["Dreambreaker",290,85],["Veil Collapse",250,80],["Queen's Final Illusion",220,75]],
 black:[["Abyssal Sentence",460,100],["Nightfall Ruin",400,95],["Soulchain Cataclysm",340,90],["Void Requiem",300,85],["Graveking's Wrath",260,80],["Endless Dark",230,75]],
 "purple-black":[["Eclipse Dominion",470,100],["Rift Emperor's Fall",410,95],["Starless Cataclysm",350,90],["Void Crown Breaker",310,85],["Dimensional Ruin",270,80],["Last Eclipse",240,75]],
 green:[["Worldroot Rend",520,100],["Emerald Cataclysm",650,95],["Thousand-Thorn Barrage",760,90],["Verdant Extinction",900,85],["Gaia's Devouring Grasp",1020,80],["Sovereign's Final Bloom",1150,70]],
 silver:[["Moonsteel Execution",540,100],["Glacier Guillotine",670,95],["Whiteout Requiem",780,90],["Absolute Winter",920,85],["Frozen Kingdom Breaker",1040,80],["Last Light of the Glacier",1170,70]],
 gold:[["Crownfall Cleave",560,100],["Relic-Core Detonation",690,95],["Midas Judgment",800,90],["Imperial Bankruptcy",940,85],["Thronebreaker Decree",1060,80],["Eternal Hoard Collapse",1200,70]],
 teal:[["Trenchbreaker Fang",580,100],["Maelstrom Rupture",710,95],["Pressure Abyss",820,90],["Abyssal Pressure Collapse",960,85],["Leviathan's Judgment",1090,80],["Tideborn World-Ender",1230,70]],
 crimson:[["Dreadwyrm Talon",600,100],["Scarlet Starfire",730,95],["Blood Eclipse",850,90],["Bloodstar Annihilation",990,85],["Rift Devourer's Wrath",1120,80],["Crimson Endfall",1260,70]],
 white:[["Ivory Sentence",620,100],["Pale Radiance",750,95],["Judgment of Winter",870,90],["Pale Verdict",1010,85],["Seraphic Rupture",1140,80],["Last Dawn Decree",1290,70]],
 azure:[["Voidbolt Pierce",640,100],["Hexstorm Barrage",770,95],["Aether Collapse",890,90],["Hexarch's Null Tempest",1030,85],["Storm-Eater Nova",1170,80],["Azure Oblivion",1320,70]],
 bronze:[["Sunforged Cleave",660,100],["Ancient Arsenal",790,95],["Gilded Warfall",910,90],["Solar Arsenal Protocol",1050,85],["Bronze Age Extinction",1190,80],["Warden's Final Campaign",1350,70]],
 rose:[["Roseblood Rend",700,100],["Thorn Dominion",830,95],["Black Petal Ruin",960,90],["Eternal Thorn Dominion",1100,85],["Garden of Final Silence",1250,80],["Roseblood Apocalypse",1450,70]]
});
export const BOSS_PROFILES=Object.freeze({
 blue:{hp:8000,attack:400,defense:330,speed:180},
 orange:{hp:9500,attack:480,defense:390,speed:220},
 red:{hp:11000,attack:560,defense:460,speed:260},
 purple:{hp:12500,attack:640,defense:520,speed:300},
 black:{hp:14500,attack:730,defense:600,speed:350},
 "purple-black":{hp:16500,attack:820,defense:680,speed:390},
 green:{hp:18000,attack:900,defense:750,speed:420},
 silver:{hp:22000,attack:1060,defense:870,speed:500},
 gold:{hp:26000,attack:1220,defense:990,speed:580},
 teal:{hp:30000,attack:1380,defense:1110,speed:660},
 crimson:{hp:34000,attack:1540,defense:1230,speed:740},
 white:{hp:38000,attack:1700,defense:1350,speed:820},
 azure:{hp:42000,attack:1860,defense:1470,speed:900},
 bronze:{hp:46000,attack:2020,defense:1590,speed:980},
 rose:{hp:52000,attack:2250,defense:1800,speed:1100}
});
export function dungeonEnemy(key,floor){const rank=Object.keys(DUNGEONS).indexOf(key)+1,boss=floor===15,level=10+rank*5+floor*3+(boss?10:0);const b=BESTIARY[key];const name=boss?b.boss:b.mobs[Math.max(0,Math.min(b.mobs.length-1,floor-1))];const difficulty=1.7;if(boss&&BOSS_PROFILES[key]){const profile=BOSS_PROFILES[key];return {species:name,level,hp:profile.hp,maxHp:profile.hp,attack:profile.attack,defense:profile.defense,speed:profile.speed,boss,dungeonKey:key}}const hp=Math.round((70+level*7)*difficulty);return {species:name,level,hp,maxHp:hp,attack:Math.round(7+level*1.45)*difficulty,defense:Math.round(5+level*1.15)*difficulty,speed:Math.round(6+level*1.2)*difficulty,boss,dungeonKey:key}}
export function isValidDungeonBattle(battle,activeDungeon){
 const enemy=battle?.enemy;
 if(!battle||(battle.kind!=null&&!['dungeon','dungeon-party'].includes(battle.kind))||!enemy||!Object.hasOwn(DUNGEONS,activeDungeon))return false;
 if(enemy.dungeonKey!==activeDungeon||typeof enemy.species!=='string'||!enemy.species.trim())return false;
 for(const field of ['level','maxHp','attack','speed']){
  if(!Number.isFinite(Number(enemy[field]))||Number(enemy[field])<=0)return false;
 }
 if(!Number.isFinite(Number(enemy.defense))||Number(enemy.defense)<0)return false;
 const hp=Number(enemy.hp);
 if(!Number.isFinite(hp)||hp<0||hp>Number(enemy.maxHp))return false;
 if(enemy.boss===true&&enemy.species!==BESTIARY[activeDungeon].boss)return false;
 if(enemy.boss===false&&enemy.species===BESTIARY[activeDungeon].boss)return false;
 return true;
}

function splitReward(total,index,count){
 const amount=Math.max(0,Math.floor(Number(total)||0));
 const base=Math.floor(amount/count),remainder=amount%count;
 return base+(index<remainder?1:0);
}
function resolveCoopDungeonVictory(db,run,enemy,currentPlayerId){
 const eligible=(run.participants||[]).filter(id=>(Number(run.actions?.[id])||0)>0&&!run.out?.includes(id)&&db.players?.[id]);
 if(!eligible.length)return {error:'No eligible rider contributed to this dungeon floor.'};
 const boss=Boolean(enemy.boss),gate=run.dungeonKey;
 const baseXp=Math.round(winXp(enemy.level)*(boss?4:1.5));
 const baseCoins=Math.round(enemy.level*(boss?100:12));
 const reward=({blue:'oceanheart',orange:'volcanicore',red:'furycrystal',purple:'dragonpearl',black:'shadowstone','purple-black':'primalstone',green:'rootcrystal',silver:'moonshard',gold:'auricore',teal:'tidalheart',crimson:'riftblood',white:'frostsigil',azure:'stormcore',bronze:'bronzecrest',rose:'roseheart'})[gate]||'ancientscale';
 const records=[];
 for(let i=0;i<eligible.length;i++){
  const id=eligible[i],player=db.players[id],dragon=activeDragon(player);
  if(!dragon)continue;
  // Shrine benefits belong to the controlling guild, so calculate each rider's
  // reward independently instead of letting one guild's upgrade boost the party.
  const shrineLevel=territoryUpgradeLevel(db,player.guildId,dungeonRegionKey(gate),'ancientShrine');
  const shrineMultiplier=1+0.05*shrineLevel;
  const xp=splitReward(Math.round(baseXp*shrineMultiplier),i,eligible.length);
  const coins=splitReward(Math.round(baseCoins*shrineMultiplier),i,eligible.length);
  player.xp=(Number(player.xp)||0)+xp;awardRiderXp(player,xp);
  const dragonXpGain=battleXpShare(xp);awardXp(dragon,dragonXpGain);
  player.engagement??={};player.engagement.wins=(Number(player.engagement.wins)||0)+1;
  recordQuest(player,'win');
  const strongWin=Number(dragon.maxHp)>0&&Number(dragon.hp)/Number(dragon.maxHp)>=0.5;
  if(strongWin)recordQuest(player,'strongwin');
  const bond=addBond(dragon,boss?BOND_GAINS.boss:BOND_GAINS.dungeon);
  const reputation=recordReputation(player,boss?'dungeonBoss':'dungeonFloor');
  if(strongWin)reputation.push(...recordReputation(player,'strongWin'));
  const artifact=boss?grantRandomArtifact(player,{chance:35}):null;
  let soulDrop=null,corruption=null,fusionCore=false;
  if(boss){
   if(canGiveItem(player,reward,1))giveItem(player,reward,1);
   if(canGiveItem(player,'xpmanual',1))giveItem(player,'xpmanual',1);
   soulDrop=awardSoulFragment(player,dragon,{source:'dungeonBoss',enemy:{species:enemy.species,dragonClass:enemy.dragonClass},chance:100});
   corruption=exposeDragon(dragon,15);
   fusionCore=canGiveItem(player,'fusioncore',1)&&giveItem(player,'fusioncore',1);
   player.dungeonClears=(Number(player.dungeonClears)||0)+1;
   player.activeDungeon=null;player.dungeonFloor=0;
  }else{
   player.dungeonFloor=(Number(player.dungeonFloor)||run.floor)+1;
  }
  const credited=creditCurrency(player,coins);
  if(credited.error)return {error:credited.error};
  const history=Array.isArray(player.dungeonRewardHistory)?player.dungeonRewardHistory:[];history.push({runId:run.id,dungeonKey:gate,floor:run.floor,boss,xp,berries:coins,item:boss?reward:null,at:Date.now()});player.dungeonRewardHistory=history.slice(-100);
  records.push({playerId:id,name:String(player.whatsappName||player.username||'Rider'),xp,coins,dragonXpGain,bond,reputation,artifact,soulDrop,corruption,fusionCore,reward:boss?reward:null,dragon:dragon.species});
 }
 const party=db.dungeonParties?.[run.group];
 if(party){party.members=party.members.filter(id=>eligible.includes(id));if(!party.members.includes(party.leader))party.leader=party.members[0]||null;if(!boss)party.floor=run.floor+1;run.leader=party.leader;}
 for(const id of run.participants||[]){
  const player=db.players?.[id];if(!player)continue;
  player.dungeonBattle=null;delete player.dungeonRunId;delete player.pendingBattleSwitch;
  if(!eligible.includes(id)){player.activeDungeon=null;player.dungeonFloor=0;}
 }
 finishBattleState(run,{reason:boss?'boss-defeated':'floor-cleared'});
 run.rewardRecords=structuredClone(records);
 const own=records.find(item=>item.playerId===currentPlayerId)||records[0];
 return {
  won:true,cleared:boss,coop:true,coopFinished:true,coopKeepParty:!boss,leader:run.leader,coopRewards:records,
  floor:run.floor,xp:own.xp,coins:own.coins,dragonXpGain:own.dragonXpGain,
  dragonSpecies:own.dragon,dragonLevel:activeDragon(db.players[own.playerId])?.level,
  enemyName:enemy.species,enemyHp:0,enemyMaxHp:enemy.maxHp,damage:0,move:'Final strike',
  reward:boss?reward:null,bond:own.bond,artifact:own.artifact,reputation:own.reputation,
  soulDrop:own.soulDrop,corruption:own.corruption,fusionCore:own.fusionCore,boss
 };
}

export function dungeonFight(p,slot,db=null,sharedRun=null,playerId=null){
 const battle=sharedRun||p.dungeonBattle;
 if(!battle)return {error:'No dungeon monster. Use _dungeon next.'};
 if(!isValidDungeonBattle(battle,p.activeDungeon))return {error:'Dungeon battle data is invalid. Leave the dungeon and start a fresh run.'};
 if(sharedRun&&(!playerId||!sharedRun.participants?.includes(playerId)||sharedRun.out?.includes(playerId)))return {error:'You are not an active rider in this co-op dungeon run.'};
 const d=activeDragon(p);
 if(p.pendingBattleSwitch){
  // Faint status is determined by live HP, never by a stale stored dragon ID.
  // A revived/reselected healthy dragon must be allowed to resume combat.
  if(!d||Number(d.hp)<=0){
   return {needsSwitch:true,dragonFainted:true,error:'Your active party member has fainted. Choose a healthy replacement with _swap <slot>.'};
  }
  delete p.pendingBattleSwitch;
 }
 if(!d||Number(d.hp)<=0)return {error:'No healthy active party member. Leave and recover.'};ensureMoves(d);const moves=colossusMoves(d)||d.moves;if(!Number.isInteger(slot)||slot<1||slot>(moves?.length||0))return {error:'Select a move from 1 to '+(moves?.length||0)+'.'};const move=moves?.[slot-1];if(!move)return {error:'That move is not available.'};if(!spendMovePP(move))return {error:'🔋 '+move.name+' is out of PP! Choose another move or use rest to recover.'};recordMoveType(p,move.type);touchBattleState(battle);const enemy=battle.enemy;const combatDragon=effectiveDragonStats(p,d);const attack=resolveAttack({attacker:combatDragon,defender:enemy,move,resolveMatchup:(attackType,defenseType)=>matchup(attackType,defenseType),variance:2});const {accuracy,miss,damage,effectiveness}=attack;if(sharedRun&&playerId)sharedRun.actions[playerId]=(Number(sharedRun.actions?.[playerId])||0)+1;if(!miss&&move.effect)applyMoveEffect(p,d,move);if(enemy.hp===0){if(sharedRun)return resolveCoopDungeonVictory(db,sharedRun,enemy,playerId);finishBattleState(battle,{reason:enemy.boss?'boss-defeated':'enemy-defeated'});const shrineLevel=db?territoryUpgradeLevel(db,p.guildId,dungeonRegionKey(p.activeDungeon),'ancientShrine'):0;const shrineMultiplier=1+0.05*shrineLevel;const xp=Math.round(winXp(enemy.level)*(enemy.boss?4:1.5)*leadCharmMultiplier(p,d,'wisdomcharm')*shrineMultiplier);p.xp=(p.xp||0)+xp;awardRiderXp(p,xp);awardXp(d,battleXpShare(xp));p.engagement??={};p.engagement.wins=(p.engagement.wins||0)+1;recordQuest(p,'win');const strongWin=Number(d.maxHp)>0&&Number(d.hp)/Number(d.maxHp)>=0.5;if(strongWin)recordQuest(p,'strongwin');const bond=addBond(d,enemy.boss?BOND_GAINS.boss:BOND_GAINS.dungeon);const reputation=recordReputation(p,enemy.boss?'dungeonBoss':'dungeonFloor');if(strongWin)reputation.push(...recordReputation(p,'strongWin'));const artifact=enemy.boss?grantRandomArtifact(p,{chance:35}):null;const coins=Math.round(enemy.level*(enemy.boss?100:12)*shrineMultiplier);const credited=creditCurrency(p,coins);if(credited.error)throw new Error(credited.error);p.dungeonFloor=(p.dungeonFloor||1)+1;p.dungeonBattle=null;if(enemy.boss){const reward=({blue:'oceanheart',orange:'volcanicore',red:'furycrystal',purple:'dragonpearl',black:'shadowstone','purple-black':'primalstone',green:'rootcrystal',silver:'moonshard',gold:'auricore',teal:'tidalheart',crimson:'riftblood',white:'frostsigil',azure:'stormcore',bronze:'bronzecrest',rose:'roseheart'})[enemy.dungeonKey]||'ancientscale';if(!canGiveItem(p,reward,1)||!canGiveItem(p,'xpmanual',1))throw new Error('Dungeon reward inventory is invalid; reward transaction cancelled.');if(!giveItem(p,reward,1)||!giveItem(p,'xpmanual',1))throw new Error('Dungeon item reward failed; reward transaction cancelled.');const soulDrop=awardSoulFragment(p,d,{source:'dungeonBoss',enemy:{species:enemy.species,dragonClass:enemy.dragonClass},chance:100});const corruption=exposeDragon(d,15);const fusionCore=canGiveItem(p,'fusioncore',1)&&giveItem(p,'fusioncore',1);p.dungeonClears=(p.dungeonClears||0)+1;p.activeDungeon=null;p.dungeonFloor=0;return {won:true,cleared:true,bond,reputation,artifact,soulDrop,corruption,fusionCore,xp,dragonXpGain:battleXpShare(xp),dragonXp:d.xp,dragonLevel:d.level,dragonTotalXp:d.totalXp,coins,reward,ppRemaining:move.pp,move:move.name,miss,damage,accuracy,enemyName:enemy.species,enemyHp:0,enemyMaxHp:enemy.maxHp,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp}}return {won:true,bond,reputation,xp,dragonXpGain:battleXpShare(xp),dragonXp:d.xp,dragonLevel:d.level,dragonTotalXp:d.totalXp,coins,floor:p.dungeonFloor,ppRemaining:move.pp,move:move.name,miss,damage,accuracy,enemyName:enemy.species,enemyHp:0,enemyMaxHp:enemy.maxHp,dragonSpecies:d.species,dragonHp:d.hp,dragonMaxHp:d.maxHp}}const attacks=enemy.boss?BOSS_MOVES[enemy.dungeonKey]:MONSTER_MOVES[enemy.species];const enemyMove=attacks?.[randomInt(attacks.length)]?.slice()||[enemy.species+' Strike',Math.round(enemy.level*.8),85];const counterHit=randomInt(100)<enemyMove[2];const colossal=isColossusEntity(d);let counter=counterHit?dungeonCounterDamage(enemy,enemyMove,combatDragon.defense,colossal,false):0;const specialTriggered=Boolean(enemy.boss&&damage>500&&!battle.specialUsed);let specialDescription=null;if(specialTriggered){battle.specialUsed=true;const special=BOSS_SPECIALS[enemy.dungeonKey];enemyMove[0]=special.name;specialDescription=special.description;counter=dungeonCounterDamage(enemy,enemyMove,combatDragon.defense,colossal,true);}const hpBefore=Number(d.hp)||0;d.hp=Math.max(0,hpBefore-counter);const counterMiss=specialTriggered?false:!counterHit;if(sharedRun){for(const id of sharedRun.participants||[]){const member=db.players?.[id];if(member?.dungeonBattle?.runId===sharedRun.id)member.dungeonBattle.enemy=structuredClone(enemy);}}const survivors=hasHealthyPartyMember(p);if(!survivors){
 if(sharedRun){
  sharedRun.out=Array.isArray(sharedRun.out)?sharedRun.out:[];
  if(playerId&&!sharedRun.out.includes(playerId))sharedRun.out.push(playerId);
  p.dungeonBattle=null;p.activeDungeon=null;p.dungeonFloor=0;delete p.dungeonRunId;delete p.pendingBattleSwitch;
  const party=db?.dungeonParties?.[sharedRun.group];if(party)party.members=party.members.filter(id=>id!==playerId);
  const remaining=(sharedRun.participants||[]).some(id=>!sharedRun.out.includes(id)&&hasHealthyPartyMember(db.players?.[id]||{}));
  if(!remaining){
   finishBattleState(sharedRun,{reason:'party-defeated'});
   for(const id of sharedRun.participants||[]){const member=db.players?.[id];if(member){member.dungeonBattle=null;member.activeDungeon=null;member.dungeonFloor=0;delete member.dungeonRunId;delete member.pendingBattleSwitch;}}
   return {lost:true,coop:true,coopFinished:true,coopFailed:true,damage,counter,enemyMove:enemyMove?.[0],boss:enemy.boss,specialTriggered,specialDescription,counterMiss,dragonHp:d.hp,dragonMaxHp:d.maxHp,dragonSpecies:d.species,enemyName:enemy.species,enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp};
  }
  return {lost:true,coop:true,coopParticipantLost:true,damage,counter,enemyMove:enemyMove?.[0],boss:enemy.boss,specialTriggered,specialDescription,counterMiss,dragonHp:d.hp,dragonMaxHp:d.maxHp,dragonSpecies:d.species,enemyName:enemy.species,enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp};
 }
 finishBattleState(battle,{reason:'party-defeated'});p.dungeonBattle=null;p.activeDungeon=null;p.dungeonFloor=0;delete p.pendingBattleSwitch;
 return {lost:true,damage,counter,enemyMove:enemyMove?.[0],boss:enemy.boss,specialTriggered,specialDescription,counterMiss,dragonHp:d.hp,dragonMaxHp:d.maxHp,dragonSpecies:d.species,ppRemaining:move.pp,move:move.name,miss,accuracy,enemyName:enemy.species,enemyHp:enemy.hp,enemyMaxHp:enemy.maxHp}
}if(d.hp===0){p.pendingBattleSwitch={dungeon:true,dragonId:d.id,createdAt:Date.now()};return {needsSwitch:true,dragonFainted:true,damage,counter,enemyHp:enemy.hp,enemyName:enemy.species,enemyMaxHp:enemy.maxHp,dragonHp:d.hp,dragonMaxHp:d.maxHp,dragonSpecies:d.species,miss,accuracy,effectiveness,move:move.name,enemyMove:enemyMove?.[0],boss:enemy.boss,specialTriggered,specialDescription,counterMiss,ppRemaining:move.pp}}return {coop:Boolean(sharedRun),damage,counter,enemyHp:enemy.hp,enemyName:enemy.species,enemyMaxHp:enemy.maxHp,dragonHp:d.hp,dragonMaxHp:d.maxHp,dragonSpecies:d.species,hpLost:hpBefore-d.hp,miss,accuracy,effectiveness,move:move.name,enemyMove:enemyMove?.[0],boss:enemy.boss,specialTriggered,specialDescription,counterMiss,ppRemaining:move.pp}}
