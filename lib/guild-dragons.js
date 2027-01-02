import {randomUUID} from 'node:crypto';
import {mythicalBaselineStats,dragonProfile} from './dragon-combat-profile.js';
import {MOVE_TYPES} from './move-types.js';
import {addDragon,ensureCollection} from './collection.js';

export const GUILD_DRAGON_SUPPLY_PER_SPECIES=6;
export const GUILD_DRAGONS=Object.freeze({
 voidark:Object.freeze({species:'Voidark',title:'The Cybervoid Sovereign',tier:'T6',rank:'Divine',classKey:'mystery',multiplier:1.35,moves:Object.freeze([
  ['Void Rend','void',200,90,20,'A focused tear through the target with raw void force.'],
  ['Event Horizon','gravity',250,95,15,'A crushing gravity well pulls the target inward.'],
  ['Nullfire','null',300,90,10,'Null energy burns away the target’s defenses.'],
  ['Cybervoid Erasure','dimensional',400,100,10,'A dimensional deletion strike from the Cybervoid Sovereign.']
 ])}),
 voltharion:Object.freeze({species:'Voltharion',title:'The Volcalion',tier:'T6',rank:'Volcanic',classKey:'stoker',multiplier:1.35,moves:Object.freeze([
  ['Inferno Fang','fire',200,95,20,'A blazing bite that leaves a trail of fire.'],
  ['Lava Spit','lava',240,90,15,'Molten lava erupts across the battlefield.'],
  ['Sky Splitter Roar','wind',300,90,12,'A roaring shockwave splits the air.'],
  ['Cataclysm Breath','magma',400,85,8,'A concentrated volcanic breath erupts in a final surge.']
 ])}),
 aetherion_omega:Object.freeze({species:'Aetherion Omega',title:'The End of Stars',tier:'TS',rank:'Primordial',classKey:'strike',multiplier:1.5,moves:Object.freeze([
  ['Void Maw','void',250,95,15,'A stellar void consumes the target’s momentum.'],
  ['Galaxy Collapse','cosmic',320,90,12,'A collapsing galaxy releases overwhelming force.'],
  ['Eternal Eclipse','astral',400,90,10,'An endless eclipse strikes with astral energy.'],
  ['OMEGA EXTINCTION','reality',500,85,5,'The final reality-ending technique of Aetherion Omega.']
 ])})
});
const keyFor=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function guildDragonInfo(query){
 const key=keyFor(query);if(!key)return null;
 return Object.values(GUILD_DRAGONS).find(entry=>keyFor(entry.species)===key||keyFor(entry.title)===key||keyFor(entry.species).includes(key))||null;
}
export function ensureGuildDragonStock(db){
 db.guildDragonStock=db.guildDragonStock&&typeof db.guildDragonStock==='object'?db.guildDragonStock:{};
 for(const [key,entry] of Object.entries(GUILD_DRAGONS)){
  const stock=db.guildDragonStock[key]&&typeof db.guildDragonStock[key]==='object'?db.guildDragonStock[key]:{};
  stock.total=GUILD_DRAGON_SUPPLY_PER_SPECIES;
  stock.distributed=Array.isArray(stock.distributed)?stock.distributed:[];
  stock.distributed=stock.distributed.filter(item=>item&&typeof item.copyId==='string'&&typeof item.guildId==='string');
  db.guildDragonStock[key]=stock;
 }
 return db.guildDragonStock;
}
export function guildDragonStockStatus(db){
 const stock=ensureGuildDragonStock(db);
 return Object.entries(GUILD_DRAGONS).map(([key,entry])=>({key,species:entry.species,tier:entry.tier,rank:entry.rank,total:stock[key].total,distributed:stock[key].distributed.length,remaining:Math.max(0,stock[key].total-stock[key].distributed.length)}));
}
export function createGuildDragon(species,guildId,ownerPlayerId,copyId){
 const entry=guildDragonInfo(species);
 if(!entry)return {error:'Unknown Guild Dragon.'};
 const base=mythicalBaselineStats(100,5),profile=dragonProfile(entry.species,entry.classKey),scale=entry.multiplier;
 const stats={maxHp:Math.round(base.maxHp*scale),attack:Math.round(base.attack*scale),defense:Math.round(base.defense*scale),speed:Math.round(base.speed*scale),crit:Math.round(10*scale)};
 const moves=entry.moves.map(([name,element,power,accuracy,pp,description])=>({
  name,element,type:MOVE_TYPES[element]?.combat||'normal',power,accuracy,pp,maxPP:pp,description
 }));
 const dragon={
  id:'guild-dragon:'+randomUUID(),species:entry.species,dragonClass:entry.classKey,element:entry.rank,
  level:100,xp:0,totalXp:0,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
  crit:stats.crit,powerLevel:stats.maxHp+stats.attack*2+stats.defense*2+stats.speed*2+stats.crit*10,
  role:profile.role,combatType:profile.type,moves,lostMoves:[],moveCredits:0,
  rarity:'Guild Exclusive',powerTier:entry.tier==='TS'?6:6,origin:'Guild Dragon',guildDragon:true,guildBound:true,
  guildId, guildCopyId:copyId,guildOwnerId:ownerPlayerId,guildTier:entry.tier,guildRank:entry.rank,
  guildMultiplier:scale,acquiredAt:new Date().toISOString(),tradable:false,isStarter:false
 };
 return dragon;
}
export function issueGuildDragon(db,guild,species){
 const entry=guildDragonInfo(species);
 if(!entry)return {error:'Choose Voidark, Voltharion or Aetherion Omega.'};
 ensureGuildDragonStock(db);
 const key=Object.keys(GUILD_DRAGONS).find(id=>GUILD_DRAGONS[id]===entry),stock=db.guildDragonStock[key];
 if(stock.distributed.length>=stock.total)return {error:entry.species+' is SOLD OUT. All six copies have been distributed.'};
 const owner=db.players?.[guild?.leader];
 if(!guild||!owner)return {error:'The target guild must have a registered guild leader.'};
 guild.guildDragons=Array.isArray(guild.guildDragons)?guild.guildDragons:[];
 const copyNumber=stock.distributed.length+1,copyId='GD-'+key.toUpperCase()+'-'+String(copyNumber).padStart(2,'0');
 if(stock.distributed.some(item=>item.copyId===copyId))return {error:'That copy record already exists. Distribution cancelled.'};
 const dragon=createGuildDragon(entry.species,guild.id,guild.leader,copyId);
 if(dragon.error)return dragon;
 try{addDragon(owner,dragon,'den');}catch(error){return {error:'Could not add the Guild Dragon to the leader’s collection: '+error.message};}
 const record={copyId,species:entry.species,tier:entry.tier,rank:entry.rank,guildId:guild.id,guildName:guild.name,ownerPlayerId:guild.leader,dragonId:dragon.id,issuedAt:Date.now(),dragon:structuredClone(dragon)};
 guild.guildDragons.push(record);stock.distributed.push({copyId,guildId:guild.id,guildName:guild.name,ownerPlayerId:guild.leader,distributedAt:record.issuedAt});
 return {ok:true,dragon:structuredClone(dragon),record:structuredClone(record),remaining:stock.total-stock.distributed.length};
}
function removeFromPlayer(player,dragonId){
 if(!player)return null;ensureCollection(player);
 const dragon=player.dragons.find(item=>String(item?.id)===String(dragonId))||null;
 player.dragons=player.dragons.filter(item=>String(item?.id)!==String(dragonId));
 player.party=player.party.filter(id=>String(id)!==String(dragonId));
 player.den=player.den.filter(id=>String(id)!==String(dragonId));
 if(String(player.activeDragonId)===String(dragonId))delete player.activeDragonId;
 ensureCollection(player);
 return dragon;
}
export function transferGuildDragons(db,guild,oldLeader,newLeader){
 if(!guild||!Array.isArray(guild.guildDragons)||oldLeader===newLeader)return 0;
 const oldPlayer=db.players?.[oldLeader],newPlayer=db.players?.[newLeader];
 if(!newPlayer)return 0;
 ensureCollection(newPlayer);let moved=0;
 for(const record of guild.guildDragons){
  const dragon=removeFromPlayer(oldPlayer,record.dragonId)||structuredClone(record.dragon||{});
  if(!dragon?.id||newPlayer.dragons.some(item=>String(item?.id)===String(dragon.id)))continue;
  dragon.guildDragon=true;dragon.guildBound=true;dragon.guildId=guild.id;dragon.guildOwnerId=newLeader;dragon.tradable=false;dragon.level=100;dragon.xp=0;dragon.totalXp=0;
  try{addDragon(newPlayer,dragon,'den');}catch{continue;}
  record.ownerPlayerId=newLeader;record.dragonId=dragon.id;record.dragon=structuredClone(dragon);moved++;
 }
 return moved;
}
export function releaseGuildDragons(db,guild,leaderId){
 if(!guild||!Array.isArray(guild.guildDragons))return 0;
 const leader=db.players?.[leaderId];if(!leader)return 0;
 ensureCollection(leader);let released=0;
 for(const record of guild.guildDragons){
  let dragon=leader.dragons.find(item=>String(item?.id)===String(record.dragonId));
  if(!dragon){
   dragon=structuredClone(record.dragon||{});
   if(!dragon?.id)continue;
   try{addDragon(leader,dragon,'den');}catch{continue;}
  }
  dragon.guildBound=false;dragon.guildDragon=false;delete dragon.guildId;delete dragon.guildOwnerId;dragon.releasedFromGuild=guild.id;dragon.releasedAt=Date.now();dragon.tradable=true;released++;
 }
 guild.guildDragons=[];
 return released;
}
export function giveGuildDragon(db,guild,leaderId,recipientId,query){
 if(!guild)return {error:'You are not in a guild.'};
 if(guild.leader!==leaderId)return {error:'Only the guild leader can give Guild Dragons to members.'};
 if(!db.players?.[recipientId])return {error:'The recipient must be registered with COCO.'};
 if(!(guild.members||[]).includes(recipientId))return {error:'The recipient is not a guild member.'};
 if(recipientId===leaderId)return {error:'Choose a guild member, not yourself.'};
 const key=String(query||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
 const record=(guild.guildDragons||[]).find(item=>{
  const copy=String(item.copyId||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const species=String(item.species||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  return key&&(copy===key||species===key||copy.includes(key)||species.includes(key));
 });
 if(!record)return {error:'Guild Dragon copy not found. Use !guilddragons to see your guild copies.'};
 const currentOwnerId=record.ownerPlayerId||guild.leader;
 const currentOwner=db.players?.[currentOwnerId],recipient=db.players?.[recipientId];
 if(!currentOwner||!recipient)return {error:'Player data is missing.'};
 ensureCollection(currentOwner);ensureCollection(recipient);
 let dragon=currentOwner.dragons.find(item=>String(item?.id)===String(record.dragonId));
 if(!dragon&&record.dragon){
  dragon=structuredClone(record.dragon);
  try{addDragon(currentOwner,dragon,'den');}catch{}
 }
 if(!dragon)return {error:'The Guild Dragon record exists but the dragon is missing.'};
 if(recipient.dragons.some(item=>String(item?.id)===String(dragon.id)))return {error:'The recipient already has this Guild Dragon.'};
 currentOwner.dragons=currentOwner.dragons.filter(item=>String(item?.id)!==String(dragon.id));
 currentOwner.party=(currentOwner.party||[]).filter(id=>String(id)!==String(dragon.id));
 currentOwner.den=(currentOwner.den||[]).filter(id=>String(id)!==String(dragon.id));
 if(String(currentOwner.activeDragonId)===String(dragon.id))delete currentOwner.activeDragonId;
 ensureCollection(currentOwner);
 dragon.guildDragon=true;dragon.guildBound=true;dragon.guildId=guild.id;dragon.guildOwnerId=recipientId;dragon.tradable=false;dragon.level=100;
 try{addDragon(recipient,dragon,'den');}catch(error){return {error:'Could not add the Guild Dragon to the recipient: '+error.message};}
 record.ownerPlayerId=recipientId;record.dragonId=dragon.id;record.dragon=structuredClone(dragon);
 return {ok:true,species:dragon.species,copyId:record.copyId,recipientName:recipient.whatsappName||recipient.username||recipientId,ownerName:currentOwner.whatsappName||currentOwner.username||currentOwnerId};
}
