// Guild progression: shared XP, levels, perks, treasury and a weekly guild mission.
// Pure data helpers live here so commands and tests can share one source of truth.
import {recordTerritoryEvent,guildTerritoryBonus,territoryEventLines} from './territories.js';
export const GUILD_MAX_LEVEL=10;
export const GUILD_LEVEL_XP=Object.freeze([0,200,500,1000,2000,3500,5500,8000,11000,15000]);
export const GUILD_XP_PER_LEVEL_BONUS=0.03;
export const GUILD_COIN_PERKS=Object.freeze([0,0.03,0.06,0.09,0.12,0.15,0.18,0.21,0.24,0.27]);
export const WEEK_MS=7*24*60*60*1000;
export const GUILD_WEEKLY_MISSION_REWARD=1000;
export const GUILD_PROJECT_COST=1000;
export const GUILD_PROJECT_XP=100;
export const GUILD_XP_GAINS=Object.freeze({
 wildWin:5,
 capture:5,
 dungeonFloor:3,
 dungeonBoss:15,
 pvpWin:15,
 raidWin:50,
 tournamentWin:30,
 sovereignWin:60
});
export const GUILD_MISSIONS=Object.freeze([
 {id:'wild',label:'Win 60 wild battles together',event:'wildWin',target:60},
 {id:'catch',label:'Catch 20 wild dragons together',event:'capture',target:20},
 {id:'dungeon',label:'Clear 40 dungeon floors together',event:'dungeonFloor',target:40},
 {id:'pvp',label:'Win 10 PvP duels together',event:'pvpWin',target:10},
 {id:'raid',label:'Defeat 5 raid bosses together',event:'raidWin',target:5},
 {id:'boss',label:'Defeat 10 dungeon bosses together',event:'dungeonBoss',target:10}
]);
export const GUILD_PERKS=Object.freeze([
 {level:2,name:'Rider Fund',icon:'💰',description:'+3% Berries from wild and PvP wins per guild level above 1.'},
 {level:4,name:'War Chest',icon:'🏦',description:'Treasury donations are shown on the guild card.'},
 {level:6,name:'High Banner',icon:'🚩',description:'Guild appears with its level in the rankings.'},
 {level:8,name:'Elder Hall',icon:'🏛️',description:'+18% or more Berries from wins at high levels.'},
 {level:10,name:'Legendary Guild',icon:'👑',description:'Maximum guild level.'}
]);

const cleanXp=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;};
const cleanCoins=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;};

export function weekNumber(now=Date.now()){return Math.floor(Math.max(0,Number(now)||0)/WEEK_MS);}

export function ensureGuild(guild,now=Date.now()){
 if(!guild||typeof guild!=='object')return guild;
 guild.xp=cleanXp(guild.xp);
 guild.treasury=cleanCoins(guild.treasury);
 guild.level=guildLevel(guild.xp);
 guild.officers=Array.isArray(guild.officers)?guild.officers:[];
 guild.members=Array.isArray(guild.members)?guild.members:[];
 const week=weekNumber(now);
 const current=guild.mission&&typeof guild.mission==='object'?guild.mission:null;
 if(!current||current.week!==week){
  const def=GUILD_MISSIONS[week%GUILD_MISSIONS.length];
  guild.mission={week,id:def.id,label:def.label,event:def.event,target:def.target,progress:0,completed:false,completedAt:null};
 }else{
  current.progress=cleanXp(current.progress);
  current.target=cleanXp(current.target)||1;
  current.completed=Boolean(current.completed);
 }
 return guild;
}

export function guildLevel(xp){
 const value=cleanXp(xp);
 let level=1;
 for(let i=0;i<GUILD_LEVEL_XP.length;i++)if(value>=GUILD_LEVEL_XP[i])level=i+1;
 return Math.min(GUILD_MAX_LEVEL,level);
}

export function guildLevelProgress(guild){
 ensureGuild(guild);
 const level=guild.level;
 const current=GUILD_LEVEL_XP[level-1]||0;
 const next=level>=GUILD_MAX_LEVEL?null:GUILD_LEVEL_XP[level];
 return {level,xp:guild.xp,current,next,remaining:next===null?0:Math.max(0,next-guild.xp)};
}

export function guildCoinMultiplier(guild){
 if(!guild)return 1;
 const level=guildLevel(ensureGuild(guild).xp);
 return 1+(GUILD_COIN_PERKS[level-1]??0);
}

export function playerGuild(db,playerId){
 const id=db?.players?.[playerId]?.guildId;
 if(!id)return null;
 const guild=db?.guilds?.[id]||Object.values(db?.guilds||{}).find(g=>g.id===id)||null;
 return guild?ensureGuild(guild):null;
}

export function playerGuildCoinMultiplier(db,playerId){
 const guild=playerGuild(db,playerId);
 return guild?guildCoinMultiplier(guild):1;
}

export function coinMultiplierForPlayer(db,player){
 const guild=player?.guildId&&db?.guilds?.[player.guildId];
 return guild?guildCoinMultiplier(guild)*guildTerritoryBonus(db,guild.id):1;
}

export function guildPerks(level){
 return GUILD_PERKS.filter(perk=>level>=perk.level);
}

export function recordGuildEvent(db,playerId,event,amount=1,now=Date.now()){
 const guild=playerGuild(db,playerId);
 if(!guild)return null;
 const base=GUILD_XP_GAINS[event];
 if(!base)return null;
 const gain=Math.max(1,Math.floor(Number(amount)||1))*base;
 const fromLevel=guild.level;
 guild.xp=cleanXp(guild.xp)+gain;
 guild.level=guildLevel(guild.xp);
 let missionCompleted=false;
 const mission=guild.mission;
 if(mission&&!mission.completed&&mission.event===event){
  mission.progress=Math.min(mission.target,mission.progress+Math.max(1,Math.floor(Number(amount)||1)));
  if(mission.progress>=mission.target){
   mission.completed=true;mission.completedAt=now;
   guild.xp=cleanXp(guild.xp)+100;
   guild.treasury=cleanCoins(guild.treasury)+GUILD_WEEKLY_MISSION_REWARD;
   guild.level=guildLevel(guild.xp);
   missionCompleted=true;
  }
 }
 const territory=recordTerritoryEvent(db,playerId,event,amount,now);
 return {guildId:guild.id,guildName:guild.name,xpGain:gain,level:guild.level,fromLevel,leveledUp:guild.level>fromLevel,missionCompleted,mission:guild.mission,territory};
}

export function donateToGuild(db,playerId,amount){
 const p=db?.players?.[playerId];
 if(!p)return {error:'Register as a rider first.'};
 const guild=playerGuild(db,playerId);
 if(!guild)return {error:'You are not in a guild.'};
 const value=Number(amount);
 if(!Number.isSafeInteger(value)||value<=0)return {error:'Give a positive whole amount of Berries.'};
 const balance=Number(p.coins)||0;
 if(balance<value)return {error:'Not enough Berries in your pouch.'};
 if(guild.treasury>Number.MAX_SAFE_INTEGER-value)return {error:'The guild treasury is full.'};
 p.coins=balance-value;
 guild.treasury+=value;
 return {guildName:guild.name,donated:value,treasury:guild.treasury,pouch:p.coins};
}

export function fundGuildProject(db,playerId){
 const p=db?.players?.[playerId];
 if(!p)return {error:'Register as a rider first.'};
 const guild=playerGuild(db,playerId);
 if(!guild)return {error:'You are not in a guild.'};
 if(guild.leader!==playerId)return {error:'Only the guild leader can start a guild project.'};
 if(guild.level>=GUILD_MAX_LEVEL)return {error:'The guild is already at maximum level '+GUILD_MAX_LEVEL+'.'};
 if(guild.treasury<GUILD_PROJECT_COST)return {error:'A guild project costs '+GUILD_PROJECT_COST+' Berries from the treasury. The guild has '+guild.treasury+'.'};
 const fromLevel=guild.level;
 guild.treasury-=GUILD_PROJECT_COST;
 guild.xp+=GUILD_PROJECT_XP;
 guild.level=guildLevel(guild.xp);
 return {guildName:guild.name,cost:GUILD_PROJECT_COST,xpGain:GUILD_PROJECT_XP,level:guild.level,fromLevel,leveledUp:guild.level>fromLevel,treasury:guild.treasury};
}

export function guildProgressLines(guild){
 ensureGuild(guild);
 const progress=guildLevelProgress(guild);
 const mission=guild.mission;
 const perks=guildPerks(progress.level);
 const nextPerk=GUILD_PERKS.find(perk=>perk.level>progress.level);
 const bar='█'.repeat(Math.min(10,Math.floor((progress.level/GUILD_MAX_LEVEL)*10)))+'░'.repeat(10-Math.min(10,Math.floor((progress.level/GUILD_MAX_LEVEL)*10)));
 return [
  '🏅 Guild level: '+progress.level+'/'+GUILD_MAX_LEVEL+' '+bar,
  '✨ Guild XP: '+progress.xp.toLocaleString('en-US')+(progress.next!==null?'  •  '+(progress.next-progress.xp).toLocaleString('en-US')+' to level '+(progress.level+1):'  •  Max level'),
  '🏦 Treasury: '+guild.treasury.toLocaleString('en-US')+' Berries',
  '🍓 Berries perk: +'+Math.round((guildCoinMultiplier(guild)-1)*100)+'% Berries from wild and PvP wins',
  '🎯 Guild mission: '+mission.label+' — '+mission.progress+'/'+mission.target+(mission.completed?' ✅ (treasury +'+GUILD_WEEKLY_MISSION_REWARD+')':''),
  '🎁 Perks: '+(perks.length?perks.map(p=>p.icon+' '+p.name).join(', '):'None yet')+(nextPerk?'  •  Next at level '+nextPerk.level+': '+nextPerk.name:'')
 ];
}

export function guildEventLines(event){
 if(!event)return [];
 const lines=[];
 if(event.leveledUp)lines.push('🏰 *'+event.guildName+'* reached guild level '+event.level+'!');
 if(event.missionCompleted)lines.push('🎯 Guild mission complete! Treasury +'+GUILD_WEEKLY_MISSION_REWARD+' Berries.');
 lines.push(...territoryEventLines(event.territory));
 return lines;
}
