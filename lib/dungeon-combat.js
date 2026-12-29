import {ensureMoves} from './moves.js';
import {colossusMoves} from './colossus-moves.js';
import {MONSTER_MOVES} from './dungeon-monster-moves.js';
import {randomInt} from 'node:crypto';
import {DUNGEONS} from './dungeons.js';
import {activeDragon} from './collection.js';
import {awardXp,winXp} from './progression.js';
import {awardRiderXp} from './rider-progression.js';
import {recordQuest} from './quests.js';
import {giveItem} from './items.js';
export const BESTIARY={
 blue:{mobs:['Tidal Serpent','Frost Golem','Aqua Wyvern','Abyssal Jelly','Storm Shark'],boss:'Glacior the Frozen Warden'},
 orange:{mobs:['Lava Behemoth','Flame Wolf','Magma Brute','Ember Hawk','Scorch Hound'],boss:'Ignarok the Flame Tyrant'},
 red:{mobs:['Crimson Lizard','Blood Hound','Blazing Wraith','Hell Spitter','Inferno Troll'],boss:'Varkhaz the Crimson Sovereign'},
 purple:{mobs:['Shadow Wraith','Crystal Beast','Venom Serpent','Spectral Mage','Void Spider'],boss:'Nyxara Queen of Illusions'},
 black:{mobs:['Bone Hound','Death Knight','Shadow Crawler','Void Reaper','Nightmare Chimera'],boss:'Morvath Lord of the Abyss'},
 'purple-black':{mobs:['Void Drake','Chaos Golem','Rift Wraith','Torment Hound','Astral Crawler'],boss:"Xal'thor the Eclipse Emperor"}
};
export const BOSS_MOVES=Object.freeze({
 blue:[['Frostbite Claw',68,95],['Glacial Spear',90,85],['Whiteout',105,75],['Absolute Zero',135,65],['Icebound Chains',80,90],['Frozen Cataclysm',120,70]],
 orange:[['Ember Crush',70,95],['Magma Surge',95,85],['Volcanic Burst',110,75],['Inferno Crown',140,65],['Lava Lash',85,90],['Pyroclastic Roar',125,70]],
 red:[['Crimson Slash',75,95],['Bloodstone Breaker',95,85],['Scarlet Tempest',115,75],['Sovereign Wrath',145,65],['Ruby Fang',85,90],['Crimson Reckoning',130,70]],
 purple:[['Phantom Needle',70,95],['Mirror Shatter',95,85],['Illusion Storm',110,75],['Queen\'s Mirage',140,65],['Veil Piercer',80,90],['Dreamfall',125,70]],
 black:[['Shadow Rend',75,95],['Obsidian Crush',100,85],['Abyssal Grasp',115,75],['Eternal Darkness',145,65],['Nightfall Claw',90,90],['Void Devourer',130,70]],
 'purple-black':[['Rift Cleave',80,95],['Eclipse Lance',105,85],['Chaos Collapse',125,75],['Final Eclipse',155,65],['Twilight Rupture',95,90],['Astral Oblivion',140,70]]
});
export function dungeonEnemy(key,floor){const rank=Object.keys(DUNGEONS).indexOf(key)+1,boss=floor===10,level=boss?100:rank*10+floor*4;const b=BESTIARY[key];const name=boss?b.boss:b.mobs[randomInt(b.mobs.length)];const difficulty=2;const hp=Math.round((65+level*8)*(boss?2.5:1)*difficulty);return {species:name,level,hp,maxHp:hp,attack:Math.round(7+level*1.6)*(boss?1.5:1)*difficulty,defense:Math.round(5+level*1.25)*(boss?1.5:1)*difficulty,speed:Math.round(6+level*1.3)*difficulty,boss,dungeonKey:key}}
export function dungeonFight(p,slot){const battle=p.dungeonBattle,d=activeDragon(p);if(!battle)return {error:'No dungeon monster. Use _dungeon next.'};if(!d)return {error:'No healthy dragon. Leave and recover.'};ensureMoves(d);const moves=colossusMoves(d)||d.moves;if(!Number.isInteger(slot)||slot<1||slot>(moves?.length||0))return {error:'Select a move from 1 to '+(moves?.length||0)+'.'};const move=moves?.[slot-1];if(!move)return {error:'That move is not available.'};if(Number.isFinite(move.pp)&&move.pp<=0)return {error:'🔋 '+move.name+' is out of PP! Choose another move or use rest to recover.'};if(Number.isFinite(move.pp))move.pp=Math.max(0,move.pp-1);const enemy=battle.enemy;const hit=randomInt(100)<(move.accuracy??90);const baseDamage=Math.max(1,Math.round((d.attack||10)*.65+(move.power||10)*.8));const defenseReduction=Math.min(Math.round(enemy.defense*.25),Math.round(baseDamage*.35));const damage=hit?Math.max(1,baseDamage-defenseReduction):0;enemy.hp=Math.max(0,enemy.hp-damage);if(enemy.hp===0){const xp=Math.round(winXp(enemy.level)*(enemy.boss?4:1.5));p.xp=(p.xp||0)+xp;awardRiderXp(p,xp);awardXp(d,xp);p.engagement??={};p.engagement.wins=(p.engagement.wins||0)+1;recordQuest(p,'win');const coins=enemy.level*(enemy.boss?100:12);p.coins=(p.coins||0)+coins;p.dungeonFloor=(p.dungeonFloor||1)+1;p.dungeonBattle=null;if(enemy.boss){const reward=({blue:'oceanheart',orange:'volcanicore',red:'furycrystal',purple:'dragonpearl',black:'shadowstone','purple-black':'primalstone'})[enemy.dungeonKey]||'ancientscale';giveItem(p,reward,1);giveItem(p,'xpmanual',1);p.dungeonClears=(p.dungeonClears||0)+1;p.activeDungeon=null;p.dungeonFloor=0;return {won:true,cleared:true,xp,coins,reward}}return {won:true,xp,coins,floor:p.dungeonFloor}}const attacks=enemy.boss?BOSS_MOVES[enemy.dungeonKey]:MONSTER_MOVES[enemy.species];const enemyMove=attacks?.[randomInt(attacks.length)];const counterHit=!enemyMove||randomInt(100)<enemyMove[2];const counter=counterHit?Math.max(1,Math.round(enemy.attack*.3+(enemyMove?.[1]||enemy.level*.25)*.7-(d.defense||0)*.2)):0;d.hp=Math.max(0,d.hp-counter);if(!p.dragons.some(x=>p.party.includes(x.id)&&x.hp>0)){p.dungeonBattle=null;p.activeDungeon=null;return {lost:true,damage,counter,enemyMove:enemyMove?.[0],boss:enemy.boss,counterMiss:!counterHit}}return {damage,counter,enemyHp:enemy.hp,dragonHp:d.hp,miss:!hit,accuracy:move.accuracy??90,move:move.name,enemyMove:enemyMove?.[0],boss:enemy.boss,counterMiss:!counterHit}}
