import {roleOf,roleRank} from '../lib/roles.js';
import {randomUUID} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {generateWild,REGIONS,speciesRegion,rarityHint} from '../lib/regions.js';
import {dragonSpeciesInfo,DRAGON_CLASSES} from '../lib/dragons.js';
import {mythicalInfo} from '../lib/mythicals.js';
import {combatStats,dragonProfile} from '../lib/dragon-combat-profile.js';
import {groupId,world,createSpawn} from '../lib/world-events.js';
import {checkDragonSpawnFunds,chargeDragonSpawn,DRAGON_SPAWN_FEE} from '../lib/spawn-fee.js';
import {logStaff,staffState} from '../lib/admin.js';
import {getDragonArtwork} from '../lib/dragon-artwork.js';
import {creditCreatorRevenue} from '../lib/economy.js';
import {canAccessRegionalSpawn,chargeRegionalVisitorFee} from '../lib/territories.js';

export default {name:'spawn',aliases:['spawndragon'],requiresStarter:true,description:'Spawn a random dragon, or let staff choose a species',async execute({sender,reply,prefix,phone,args=[],message,sock}){
 const group=groupId(message?.key?.remoteJid);
 const requested=args.join(' ').trim();
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first with '+prefix+'register.'};
  ensureCollection(p);
  const role=roleOf(db,phone),isStaff=roleRank(role)>=1;
  // Non-staff arguments are deliberately ignored. Only recognized staff can choose a species.
  const selectedInfo=isStaff&&requested?dragonSpeciesInfo(requested):null;
  if(isStaff&&requested&&!selectedInfo)return {error:'Unknown dragon: '+requested+'. Use an exact species name, or '+prefix+'spawndragon for a random dragon.'};
  if(selectedInfo?.mythical&&role!=='creator')return {error:'⛔ Only the Creator can manually spawn a Mythical dragon. Mythicals can still appear through natural hunts.'};
  const now=Date.now();
  if(group&&(world(db).spawns[group]||world(db).battles[group]))return {error:'This group already has a spawn or battle.'};
  if(p.activeEncounter||p.pendingRecruit)return {error:'Finish your current encounter first.'};
  if(!isStaff&&!p.dragons?.some(d=>p.party?.includes(d.id)&&d.hp>0))return {error:'No healthy dragon.'};
  const funds=checkDragonSpawnFunds(p);if(funds.error)return funds;
  if(!p.region||!REGIONS[p.region])p.region='berk';
  const region=p.region;
  let encounter=generateWild(region,0,!!db.wildMode);
  if(selectedInfo){
   const classEntry=Object.entries(DRAGON_CLASSES).find(([key,d])=>key===selectedInfo.dragonClass||d.label.toLowerCase()===String(selectedInfo.dragonClass).toLowerCase());
   const dragonClass=classEntry?.[1];
   const forcedRegion=speciesRegion(selectedInfo),encounterRegion=forcedRegion||region;
   if(encounterRegion&&REGIONS[encounterRegion]){const access=canAccessRegionalSpawn(db,encounterRegion,sender);if(!access.allowed)return {error:access.reason};const payment=chargeRegionalVisitorFee(db,encounterRegion,sender);if(payment.error)return payment;var regionalFee=payment.fee||0;}
   const label=dragonClass?.label||selectedInfo.dragonClass||'Unknown';
   if(selectedInfo.mythical){
    const myth=mythicalInfo(selectedInfo.species),level=100,stats=combatStats(selectedInfo.species,selectedInfo.dragonClass,level,5),profile=dragonProfile(selectedInfo.species,selectedInfo.dragonClass);
    encounter={...encounter,id:randomUUID(),species:selectedInfo.species,dragonClass:label,classes:[selectedInfo.dragonClass],isAlpha:false,mythical:true,mythicalClass:selectedInfo.mythicalClass,mythicalWeakness:myth?.weakness,mythicalResist:myth?.passive?.resist,ability:myth?.ability,emoji:'🌟',level,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated,role:profile.role,combatType:profile.type,rarity:selectedInfo.rarity||'Mythic',region:encounterRegion,powerTier:5,origin:'Mythical',mythicalTopMoves:true,createdAt:now};
   }else{
    const level=Math.max(1,Math.min(30,p.dragons?.[0]?.level||1)),hp=24+level*9;
    encounter={...encounter,id:randomUUID(),species:selectedInfo.species,dragonClass:label,emoji:dragonClass?.emoji||'🐉',level,hp,maxHp:hp,attack:4+level*2,rarity:selectedInfo.rarity||'Rare',region:encounterRegion,createdAt:now};
   }
  }
  if(!selectedInfo||speciesRegion(selectedInfo)===null){const access=canAccessRegionalSpawn(db,region,sender);if(!access.allowed)return {error:access.reason};const payment=chargeRegionalVisitorFee(db,region,sender);if(payment.error)return payment;regionalFee=payment.fee||0;}
  if(group){if(!createSpawn(db,group,encounter,sender,true))return {error:'Group is busy.'};}
  else p.activeEncounter=encounter;
  const fee=chargeDragonSpawn(p);const creatorPayment=creditCreatorRevenue(db,DRAGON_SPAWN_FEE,'dragon-spawn');
  if(isStaff)logStaff(db,phone,'spawndragon',encounter.species);
  return {encounter,balance:fee.balance,creatorPayment,isStaff,selected:Boolean(selectedInfo),wildMode:!!db.wildMode,regionalFee:regionalFee||0};
 });
 if(r.error)return reply(r.error);
 const e=r.encounter;
 const caption='🐉 *A WILD '+e.species+' HAS APPEARED!*\n\n'+(e.emoji||'🐉')+' Class: '+(e.dragonClass||'Unknown')+'\n💠 Rarity: '+(e.rarity||'Unknown')+' — '+rarityHint(e.rarity)+'\n📈 Level: '+e.level+'\n🌍 Region: '+(e.region||'Unknown')+'\n💰 Spawn fee: '+DRAGON_SPAWN_FEE.toLocaleString('en-US')+' Berries'+(r.regionalFee?'\n🏰 Regional visitor fee: '+r.regionalFee.toLocaleString('en-US')+' Berries':'')+'\n\nUse *'+prefix+'catch* to catch this dragon.';
 try{const artwork=await getDragonArtwork(e);return await sock.sendMessage(message.key.remoteJid,{image:artwork,caption},{quoted:message});}
 catch(error){console.error('[dragon-artwork] Spawn image failed:',error?.message||error);return reply(caption+'\n\n_(Artwork unavailable. Check the OpenAI API configuration.)_');}
}};