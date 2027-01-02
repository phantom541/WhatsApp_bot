import {dungeonRegion,regionDungeons,isBlueDungeon} from './dungeons.js';
export const dungeonRegionKey=dungeonRegion;
// Seasonal guild territory wars: guilds fight over the seven regions.
// Guild activity earns war points while a war is active. Winning gives a small coin perk.
export const TERRITORY_SEASON_MS=7*24*60*60*1000;
export const TERRITORY_GARRISON=100;
export const TERRITORY_WAR_TARGET=200;
export const TERRITORY_CHALLENGE_COST=500;
export const TERRITORY_COIN_BONUS=0.02;
export const TERRITORY_POINT_GAINS=Object.freeze({
 wildWin:1,
 capture:1,
 dungeonFloor:1,
 dungeonBoss:3,
 pvpWin:2,
 raidWin:5,
 tournamentWin:3,
 sovereignWin:5
});
export const TERRITORIES=Object.freeze({
 berk:{id:'berk',name:'Berk Cliffs',icon:'🏔️'},
 forest:{id:'forest',name:'Whispering Forest',icon:'🌲'},
 volcano:{id:'volcano',name:'Volcanic Ridge',icon:'🌋'},
 ocean:{id:'ocean',name:'Tidal Depths',icon:'🌊'},
 storm:{id:'storm',name:'Storm Peaks',icon:'⛈️'},
 ruins:{id:'ruins',name:'Ancient Ruins',icon:'🏛️'},
 sanctuary:{id:'sanctuary',name:'Hidden Sanctuary',icon:'✨'}
});
const compact=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const cleanPoints=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;};
export const seasonNumber=(now=Date.now())=>Math.floor(Math.max(0,Number(now)||0)/TERRITORY_SEASON_MS);
export const regionName=key=>TERRITORIES[key]?.name||String(key||'Unknown');

function normalizeWar(war,now){
 if(!war||typeof war!=='object'||typeof war.attacker!=='string'||!war.attacker)return null;
 const endsAt=Number(war.endsAt);
 if(!Number.isFinite(endsAt)||endsAt<=0)return null;
 return {
  attacker:war.attacker,
  defender:typeof war.defender==='string'&&war.defender?war.defender:null,
  attackerPoints:cleanPoints(war.attackerPoints),
  defenderPoints:cleanPoints(war.defenderPoints),
  attackerTarget:Math.max(TERRITORY_WAR_TARGET,cleanPoints(war.attackerTarget)||TERRITORY_WAR_TARGET),
  startedAt:Number.isFinite(Number(war.startedAt))?Number(war.startedAt):now,
  endsAt
 };
}

export function ensureTerritories(db,now=Date.now()){
 if(!db||typeof db!=='object')return {};
 if(!db.territories||typeof db.territories!=='object'||Array.isArray(db.territories))db.territories={};
 for(const t of Object.values(TERRITORIES)){
  const cur=db.territories[t.id];
  if(!cur||typeof cur!=='object'||Array.isArray(cur)){
   db.territories[t.id]={id:t.id,owner:null,garrison:0,season:seasonNumber(now),war:null};
   continue;
  }
  cur.id=t.id;
  cur.owner=typeof cur.owner==='string'&&cur.owner?cur.owner:null;
  cur.garrison=cleanPoints(cur.garrison);
  cur.season=cleanPoints(cur.season);
  cur.war=normalizeWar(cur.war,now);
 }
 return db.territories;
}

export function findTerritory(query){
 const key=compact(query);
 if(!key)return null;
 if(TERRITORIES[key])return TERRITORIES[key];
 const all=Object.values(TERRITORIES);
 return all.find(t=>compact(t.name)===key)||all.find(t=>compact(t.name).includes(key)||t.id.includes(key))||null;
}

function guildOf(db,id){
 if(!id)return null;
 return db?.guilds?.[id]||Object.values(db?.guilds||{}).find(g=>g?.id===id)||null;
}
function guildName(db,id){return guildOf(db,id)?.name||'Unknown guild';}

function resolveWar(db,territory,now){
 const war=territory.war;
 if(!war)return null;
 const previous=territory.owner;
 const captureTarget=Math.max(TERRITORY_WAR_TARGET,Number(war.attackerTarget)||TERRITORY_WAR_TARGET);
 const attackerWins=war.attackerPoints>=captureTarget
  ||(now>=war.endsAt&&(war.defender?war.attackerPoints>war.defenderPoints:war.attackerPoints>=TERRITORY_GARRISON));
 if(attackerWins){
  territory.owner=war.attacker;
  territory.garrison=TERRITORY_GARRISON;
 }else if(war.defender){
  territory.owner=war.defender;
  territory.garrison=TERRITORY_GARRISON;
 }else{
  territory.owner=null;
  territory.garrison=0;
 }
 territory.season=seasonNumber(now);
 territory.war=null;
 const winnerId=territory.owner;
 const loserId=winnerId===war.attacker?war.defender:war.attacker;
 return {
  regionId:territory.id,
  regionName:regionName(territory.id),
  territoryName:regionName(territory.id),
  attacker:war.attacker,
  defender:war.defender,
  attackerPoints:war.attackerPoints,
  defenderPoints:war.defenderPoints,
  winnerGuildId:winnerId,
  winnerGuildName:winnerId?guildName(db,winnerId):null,
  loserGuildId:loserId||null,
  loserGuildName:loserId?guildName(db,loserId):null,
  previousOwnerId:previous,
  captured:attackerWins&&previous!==winnerId,
  defended:!attackerWins&&Boolean(war.defender),
  unowned:!winnerId,
  reason:now>=war.endsAt?'timeout':'points'
 };
}

export function expireTerritories(db,now=Date.now()){
 ensureTerritories(db,now);
 const results=[];
 for(const t of Object.values(db.territories)){
  if(t.war&&now>=t.war.endsAt){
   const result=resolveWar(db,t,now);
   if(result)results.push(result);
  }
 }
 return results;
}

export function activeWarForGuild(db,guildId,now=Date.now()){
 if(!guildId)return null;
 ensureTerritories(db,now);
 const t=Object.values(db.territories).find(t=>t.war&&(t.war.attacker===guildId||t.war.defender===guildId));
 return t?{territory:t,war:t.war}:null;
}

export function guildTerritoryCount(db,guildId){
 if(!guildId||!db?.territories||typeof db.territories!=='object')return 0;
 return Object.values(db.territories).filter(t=>t?.owner===guildId).length;
}

export function guildTerritoryBonus(db,guildId){
 return 1+guildTerritoryCount(db,guildId)*TERRITORY_COIN_BONUS;
}

export function challengeTerritory(db,playerId,query,now=Date.now()){
 const p=db?.players?.[playerId];
 if(!p)return {error:'Register as a rider first.'};
 const guildId=p.guildId;
 if(!guildId)return {error:'You must be in a guild to fight for territory.'};
 const guild=guildOf(db,guildId);
 if(!guild)return {error:'Your guild was not found.'};
 if(guild.leader!==playerId)return {error:'Only the guild leader can declare a territory war.'};
 const territory=findTerritory(query);
 if(!territory)return {error:'Unknown territory. Choose: '+Object.values(TERRITORIES).map(t=>t.name).join(', ')+'.'};
 ensureTerritories(db,now);
 expireTerritories(db,now);
 const state=db.territories[territory.id];
 const busy=activeWarForGuild(db,guildId,now);
 if(busy)return {error:'Your guild is already fighting for '+regionName(busy.territory.id)+'. Finish that war first.'};
 if(state.owner===guildId)return {error:'Your guild already controls '+territory.name+'.'};
 const treasury=cleanPoints(guild.treasury);
 if(treasury<TERRITORY_CHALLENGE_COST)return {error:'A territory challenge costs '+TERRITORY_CHALLENGE_COST+' Berries from the guild treasury. The guild has '+treasury+'.'};
 guild.treasury=treasury-TERRITORY_CHALLENGE_COST;
 const defenderId=state.owner||null;
 const watchtowerLevel=defenderId?Math.max(0,Math.min(3,Math.floor(Number(state.upgrades?.watchtower)||0))):0;
 state.war={attacker:guildId,defender:defenderId,attackerPoints:0,defenderPoints:0,attackerTarget:TERRITORY_WAR_TARGET+watchtowerLevel*25,startedAt:now,endsAt:now+TERRITORY_SEASON_MS};
 return {
  ok:true,
  regionId:territory.id,
  regionName:territory.name,
  icon:territory.icon,
  guildName:guild.name,
  defender:defenderId?{id:defenderId,name:guildName(db,defenderId)}:null,
  cost:TERRITORY_CHALLENGE_COST,
  treasury:guild.treasury,
  endsAt:state.war.endsAt
 };
}

export function recordTerritoryEvent(db,playerId,event,amount=1,now=Date.now()){
 const gain=TERRITORY_POINT_GAINS[event];
 if(!gain)return null;
 const guildId=db?.players?.[playerId]?.guildId;
 if(!guildId)return null;
 ensureTerritories(db,now);
 expireTerritories(db,now);
 const territory=Object.values(db.territories).find(t=>t.war&&(t.war.attacker===guildId||t.war.defender===guildId));
 if(!territory)return null;
 const points=gain*Math.max(1,Math.floor(Number(amount)||1));
 const side=territory.war.attacker===guildId?'attacker':'defender';
 if(side==='attacker')territory.war.attackerPoints+=points;
 else territory.war.defenderPoints+=points;
 const attackerPoints=territory.war.attackerPoints,defenderPoints=territory.war.defenderPoints;
 let result=null;
 if(side==='attacker'&&attackerPoints>=Math.max(TERRITORY_WAR_TARGET,Number(territory.war.attackerTarget)||TERRITORY_WAR_TARGET))result=resolveWar(db,territory,now);
 return {
  regionId:territory.id,
  regionName:regionName(territory.id),
  guildId,
  side,
  points,
  attackerPoints,
  defenderPoints,
  resolved:Boolean(result),
  result
 };
}

export function territoryList(db,now=Date.now()){
 ensureTerritories(db,now);
 return Object.values(TERRITORIES).map(meta=>{
  const state=db.territories[meta.id];
  const war=state.war?{
   attacker:state.war.attacker,
   attackerName:guildName(db,state.war.attacker),
   defender:state.war.defender,
   defenderName:state.war.defender?guildName(db,state.war.defender):null,
   attackerPoints:state.war.attackerPoints,
   defenderPoints:state.war.defenderPoints,
   attackerTarget:Math.max(TERRITORY_WAR_TARGET,Number(state.war.attackerTarget)||TERRITORY_WAR_TARGET),
   startedAt:state.war.startedAt,
   endsAt:state.war.endsAt,
   remainingMs:Math.max(0,state.war.endsAt-now)
  }:null;
  return {
   id:meta.id,name:meta.name,icon:meta.icon,
   ownerId:state.owner,
   ownerName:state.owner?guildName(db,state.owner):null,
   garrison:state.garrison,
   season:state.season,
   war
  };
 });
}

export function territoryEventLines(territory){
 const result=territory?.result;
 if(!territory?.resolved||!result)return [];
 if(result.captured)return ['⚔️ *'+(result.winnerGuildName||'A guild')+'* captured *'+result.regionName+'*!'];
 if(result.defended)return ['🛡️ *'+(result.winnerGuildName||'A guild')+'* defended *'+result.regionName+'*.'];
 return ['🏳️ *'+result.regionName+'* is still unclaimed after the war.'];
}

// Regional dungeon access controlled by territory ownership.
export function territoryForDungeon(db,dungeonKey){
 ensureTerritories(db);
 const region=dungeonRegion(dungeonKey);
 if(!region)return null;
 return db.territories?.[region]||null;
}
export function dungeonRegionKey(dungeonKey){return dungeonRegion(dungeonKey);}
export function dungeonOwnerGuild(db,dungeonKey){
 const t=territoryForDungeon(db,dungeonKey);
 return t?.owner||null;
}
export function dungeonAccessSettings(db,dungeonKey){
 ensureTerritories(db);
 const region=dungeonRegion(dungeonKey);
 if(!region||isBlueDungeon(dungeonKey)){
  return {region:null,owner:null,memberEntry:true,outsideEntry:true,entryFee:0,permits:[],independent:true};
 }
 const t=db.territories[region];
 const owner=t?.owner||null;
 const settings=t?.dungeonAccess?.[dungeonKey]||{};
 return {
  region,owner,
  memberEntry:settings.memberEntry!==false,
  outsideEntry:Boolean(settings.outsideEntry),
  entryFee:Math.max(0,Math.floor(Number(settings.entryFee)||0)),
  permits:Array.isArray(settings.permits)?settings.permits:[]
 };
}
export function hasDungeonPermit(db,dungeonKey,playerId,now=Date.now()){
 const settings=dungeonAccessSettings(db,dungeonKey);
 return settings.permits.some(p=>p?.playerId===playerId && (!p.expiresAt || Number(p.expiresAt)>now));
}
export function canEnterDungeon(db,dungeonKey,playerId,now=Date.now()){
 ensureTerritories(db);
 if(isBlueDungeon(dungeonKey))return {allowed:true,reason:'Blue Dungeon uses its existing access rules.',owner:null,region:null,fee:0};
 const region=dungeonRegion(dungeonKey);
 if(!region)return {allowed:true,reason:'Dungeon is not assigned to a region.',owner:null,region:null,fee:0};
 const t=db.territories?.[region];
 const owner=t?.owner||null;
 const settings=dungeonAccessSettings(db,dungeonKey);
 const p=db?.players?.[playerId];
 const guildId=p?.guildId||null;
 if(!owner){
  return {allowed:true,reason:'Region is unclaimed; public access applies.',owner:null,region,fee:0};
 }
 if(guildId && guildId===owner && settings.memberEntry){
  return {allowed:true,reason:'Guild member entry allowed.',owner,region,fee:0};
 }
 if(hasDungeonPermit(db,dungeonKey,playerId,now)){
  return {allowed:true,reason:'Temporary entry permit accepted.',owner,region,fee:settings.entryFee};
 }
 if(settings.outsideEntry){
  return {allowed:true,reason:'Outside entry allowed.',owner,region,fee:settings.entryFee};
 }
 return {allowed:false,reason:'Entry restricted by the controlling guild.',owner,region,fee:settings.entryFee};
}
export const dungeonEntryAllowed=canEnterDungeon;
export const checkDungeonEntry=canEnterDungeon;
export const canAccessDungeon=canEnterDungeon;
export function dungeonEntryFee(db,dungeonKey){return dungeonAccessSettings(db,dungeonKey).entryFee;}
function territoryManager(db,actorId,dungeonKey){
 ensureTerritories(db);
 const region=dungeonRegion(dungeonKey);
 if(!region||isBlueDungeon(dungeonKey))return {error:'This dungeon does not support regional settings.'};
 const player=db?.players?.[actorId];
 const guildId=player?.guildId;
 const guild=guildOf(db,guildId);
 const territory=db.territories[region];
 if(!guild||guild.leader!==actorId||territory?.owner!==guildId){
  return {error:'Only the leader of the guild controlling this region can manage its dungeons.'};
 }
 territory.dungeonAccess=territory.dungeonAccess||{};
 territory.dungeonAccess[dungeonKey]=territory.dungeonAccess[dungeonKey]||{};
 return {territory,settings:territory.dungeonAccess[dungeonKey],guild};
}
export function setDungeonEntryFee(db,dungeonKey,actorId,fee){
 const access=territoryManager(db,actorId,dungeonKey);
 if(access.error)return access;
 const amount=Number(fee);
 if(!Number.isSafeInteger(amount)||amount<0)return {error:'Entry fee must be a whole number of 0 or more.'};
 access.settings.entryFee=amount;
 return {ok:true,region:dungeonRegion(dungeonKey),dungeon:dungeonKey,entryFee:amount};
}
export function setDungeonMemberEntry(db,dungeonKey,actorId,allowed){
 const access=territoryManager(db,actorId,dungeonKey);
 if(access.error)return access;
 access.settings.memberEntry=Boolean(allowed);
 return {ok:true,region:dungeonRegion(dungeonKey),dungeon:dungeonKey,memberEntry:Boolean(allowed)};
}
export function setDungeonOutsideEntry(db,dungeonKey,actorId,allowed){
 const access=territoryManager(db,actorId,dungeonKey);
 if(access.error)return access;
 access.settings.outsideEntry=Boolean(allowed);
 return {ok:true,region:dungeonRegion(dungeonKey),dungeon:dungeonKey,outsideEntry:Boolean(allowed)};
}
export function issueDungeonPermit(db,dungeonKey,actorId,targetPlayerId,options={}){
 const access=territoryManager(db,actorId,dungeonKey);
 if(access.error)return access;
 if(!db?.players?.[targetPlayerId])return {error:'Target rider is not registered.'};
 const duration=Number(options.duration);
 if(!Number.isSafeInteger(duration)||duration<0)return {error:'Permit duration must be a whole number of hours.'};
 const expiresAt=duration?Date.now()+duration*60*60*1000:null;
 const permits=Array.isArray(access.settings.permits)?access.settings.permits:[];
 access.settings.permits=permits.filter(p=>p?.playerId!==targetPlayerId||p.expiresAt&&Number(p.expiresAt)>Date.now());
 access.settings.permits.push({playerId:targetPlayerId,expiresAt,issuedBy:actorId,price:0});
 return {ok:true,region:dungeonRegion(dungeonKey),dungeon:dungeonKey,playerId:targetPlayerId,expiresAt};
}
// Territory spawn access for regional dragons.

// Five guild territory upgrades with gameplay effects. Each region tracks its own levels.
export const TERRITORY_UPGRADES=Object.freeze({
 dragonSanctuary:{label:'Dragon Sanctuary',aliases:['sanctuary'],costs:[25000,50000,75000],effect:'Restores 3% of the active dragon maximum HP per level after a regional wild victory.'},
 huntingGrounds:{label:'Hunting Grounds',aliases:['hunting','grounds'],costs:[20000,40000,60000],effect:'Adds +15 rare-rarity hunt weight per level in this region.'},
 tradeOutpost:{label:'Trade Outpost',aliases:['trade','outpost'],costs:[30000,60000,90000],effect:'Adds a 5% guild treasury bonus per level to regional visitor-fee payments.'},
 watchtower:{label:'Watchtower',aliases:['tower'],costs:[25000,50000,75000],effect:'Raises the attacker points needed to capture this region by 25 per level.'},
 ancientShrine:{label:'Ancient Shrine',aliases:['shrine'],costs:[40000,80000,120000],effect:'Adds 5% dungeon XP and Berries per level in this region.'}
});
const upgradeKey=query=>{
 const key=compact(query);
 return Object.entries(TERRITORY_UPGRADES).find(([id,item])=>compact(id)===key||item.aliases.some(alias=>compact(alias)===key)||compact(item.label)===key)?.[0]||null;
};
export function territoryUpgradeLevel(db,guildId,regionKey,upgrade){
 if(!guildId||!TERRITORIES[regionKey])return 0;
 const territory=db?.territories?.[regionKey];
 if(territory?.owner!==guildId)return 0;
 const key=upgradeKey(upgrade);
 const level=Number(territory?.upgrades?.[key]);
 return key&&Number.isFinite(level)?Math.max(0,Math.min(3,Math.floor(level))):0;
}
export function setTerritoryUpgrade(db,actorId,regionKey,upgrade){
 ensureTerritories(db);
 const meta=TERRITORIES[regionKey],key=upgradeKey(upgrade);
 if(!meta)return {error:'Unknown territory.'};
 if(!key)return {error:'Unknown upgrade. Choose: '+Object.values(TERRITORY_UPGRADES).map(item=>item.label).join(', ')+'.'};
 const player=db?.players?.[actorId],guildId=player?.guildId,guild=guildOf(db,guildId),territory=db.territories[regionKey];
 if(!guild||guild.leader!==actorId||territory.owner!==guildId)return {error:'Only the leader of the guild controlling this region can buy upgrades.'};
 territory.upgrades=territory.upgrades&&typeof territory.upgrades==='object'?territory.upgrades:{};
 const level=Math.max(0,Math.min(3,Math.floor(Number(territory.upgrades[key])||0)));
 if(level>=3)return {error:TERRITORY_UPGRADES[key].label+' is already at maximum level 3.'};
 const cost=TERRITORY_UPGRADES[key].costs[level],treasury=Math.max(0,Math.floor(Number(guild.treasury)||0));
 if(treasury<cost)return {error:'The upgrade costs '+cost.toLocaleString('en-US')+' Berries. Guild treasury: '+treasury.toLocaleString('en-US')+'.'};
 guild.treasury=treasury-cost;territory.upgrades[key]=level+1;
 return {ok:true,region:regionKey,upgrade:key,label:TERRITORY_UPGRADES[key].label,fromLevel:level,level:level+1,cost,treasury:guild.treasury,effect:TERRITORY_UPGRADES[key].effect};
}
export function territoryUpgradeSummary(db,regionKey){
 ensureTerritories(db);
 const territory=db.territories?.[regionKey];
 return Object.entries(TERRITORY_UPGRADES).map(([key,item])=>({key,label:item.label,level:Math.max(0,Math.min(3,Math.floor(Number(territory?.upgrades?.[key])||0))),nextCost:item.costs[Math.max(0,Math.min(2,Math.floor(Number(territory?.upgrades?.[key])||0)))]||null,effect:item.effect}));
}

export function regionOwnerGuild(db,regionKey){
 ensureTerritories(db);
 return db.territories?.[regionKey]?.owner||null;
}
export function canAccessRegionalSpawn(db,regionKey,playerId,now=Date.now()){
 ensureTerritories(db);
 const owner=regionOwnerGuild(db,regionKey);
 if(!owner)return {allowed:true,reason:'Region is unclaimed; public access applies.',owner:null};
 const p=db?.players?.[playerId];
 if(p?.guildId===owner)return {allowed:true,reason:'Controlling guild member.',owner};
 if(hasRegionalHuntPermit(db,regionKey,playerId,now))return {allowed:true,reason:'Regional hunting permit accepted.',owner,permit:true};
 return {allowed:false,reason:'This regional dragon territory is controlled by another guild. Ask its leader for a hunting permit.',owner};
}
export const canHuntRegion=canAccessRegionalSpawn;
export const regionalSpawnAllowed=canAccessRegionalSpawn;


// Regional hunting access, permits and owner-controlled visitor fees.
export const REGIONAL_SPAWN_FEE_MAX = 100_000;
function regionManager(db,actorId,regionKey){
 ensureTerritories(db);
 const region=TERRITORIES[regionKey];
 if(!region)return {error:'Unknown region.'};
 const player=db?.players?.[actorId],guildId=player?.guildId,guild=guildOf(db,guildId);
 const territory=db.territories[regionKey];
 if(!guild||guild.leader!==actorId||territory?.owner!==guildId)
  return {error:'Only the leader of the guild controlling this region can manage its hunting access.'};
 territory.huntingAccess=territory.huntingAccess||{};
 return {territory,settings:territory.huntingAccess,guild};
}
export function regionalHuntingSettings(db,regionKey){
 ensureTerritories(db);
 const territory=db.territories?.[regionKey];
 const settings=territory?.huntingAccess||{};
 return {owner:territory?.owner||null,visitorFee:Math.max(0,Math.floor(Number(settings.visitorFee)||0)),permits:Array.isArray(settings.permits)?settings.permits:[]};
}
export function setRegionalVisitorFee(db,regionKey,actorId,fee){
 const access=regionManager(db,actorId,regionKey);if(access.error)return access;
 const amount=Number(fee);
 if(!Number.isSafeInteger(amount)||amount<0||amount>REGIONAL_SPAWN_FEE_MAX)
  return {error:'Visitor fee must be a whole number from 0 to '+REGIONAL_SPAWN_FEE_MAX+' Berries.'};
 access.settings.visitorFee=amount;
 return {ok:true,region:regionKey,visitorFee:amount};
}
export function issueRegionalHuntPermit(db,regionKey,actorId,targetPlayerId,options={}){
 const access=regionManager(db,actorId,regionKey);if(access.error)return access;
 if(!db?.players?.[targetPlayerId])return {error:'Target rider is not registered.'};
 const duration=Number(options.duration??24),price=Number(options.price??0);
 if(!Number.isSafeInteger(duration)||duration<0||duration>8760)return {error:'Permit duration must be 0 to 8760 hours.'};
 if(!Number.isSafeInteger(price)||price<0)return {error:'Permit price must be a non-negative whole number of Berries.'};
 const target=db.players[targetPlayerId],balance=Number(target.coins)||0,treasury=Number(access.guild.treasury)||0;
 if(balance<price)return {error:'The rider does not have enough Berries for this permit.'};
 if(treasury>Number.MAX_SAFE_INTEGER-price)return {error:'Guild treasury is at its maximum safe limit.'};
 const now=Date.now();
 const expiresAt=duration?now+duration*60*60*1000:null;
 access.settings.permits=(Array.isArray(access.settings.permits)?access.settings.permits:[])
  .filter(item=>item?.playerId!==targetPlayerId);
 access.settings.permits.push({playerId:targetPlayerId,issuedBy:actorId,issuedAt:now,expiresAt,price});
 target.coins=balance-price;access.guild.treasury=treasury+price;
 return {ok:true,region:regionKey,playerId:targetPlayerId,expiresAt,price,treasury:access.guild.treasury};
}
export function hasRegionalHuntPermit(db,regionKey,playerId,now=Date.now()){
 const settings=regionalHuntingSettings(db,regionKey);
 return settings.permits.some(item=>item?.playerId===playerId&&(!item.expiresAt||Number(item.expiresAt)>now));
}
export function regionalVisitorFee(db,regionKey,playerId){
 const settings=regionalHuntingSettings(db,regionKey);
 if(!settings.owner||db?.players?.[playerId]?.guildId===settings.owner)return 0;
 return settings.visitorFee;
}
export function chargeRegionalVisitorFee(db,regionKey,playerId){
 const access=canAccessRegionalSpawn(db,regionKey,playerId);
 if(!access.allowed)return {error:access.reason};
 const fee=regionalVisitorFee(db,regionKey,playerId);
 if(!fee)return {fee:0};
 const player=db.players?.[playerId],guild=guildOf(db,access.owner);
 if(!player||!guild)return {error:'The regional guild payment account could not be found.'};
 const balance=Number(player.coins)||0,treasury=Number(guild.treasury)||0;
 const tradeLevel=territoryUpgradeLevel(db,access.owner,regionKey,'tradeOutpost');
 const bonus=Math.floor(fee*0.05*tradeLevel),guildCredit=fee+bonus;
 if(!Number.isSafeInteger(balance)||balance<fee)return {error:'Regional hunting access costs '+fee.toLocaleString('en-US')+' Berries. Your pouch has '+Math.max(0,balance).toLocaleString('en-US')+'.'};
 if(!Number.isSafeInteger(treasury)||treasury<0||treasury>Number.MAX_SAFE_INTEGER-guildCredit)return {error:'The guild treasury cannot accept this payment. Entry was cancelled.'};
 player.coins=balance-fee;guild.treasury=treasury+guildCredit;
 return {fee,treasury:guild.treasury,treasuryBonus:bonus};
}
