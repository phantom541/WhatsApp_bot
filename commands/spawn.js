import {roleOf,roleRank} from '../lib/roles.js';
import {randomInt,randomUUID} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {generateWild,REGIONS} from '../lib/regions.js';
import {dragonSpeciesInfo,DRAGON_CLASSES} from '../lib/dragons.js';
import {groupId,world,createSpawn} from '../lib/world-events.js';
import {checkDragonSpawnFunds,chargeDragonSpawn,DRAGON_SPAWN_FEE} from '../lib/spawn-fee.js';
import {logStaff,staffState} from '../lib/admin.js';
import {getDragonArtwork} from '../lib/dragon-artwork.js';
import {creditCreatorRevenue} from '../lib/economy.js';
import {cooldownRemaining,setCooldown} from '../lib/cooldowns.js';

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
  const now=Date.now();
  if(role==='officer'||!isStaff){
   const wait=cooldownRemaining(p,'spawn',60000,now,'lastSpawnAt');
   if(wait>0)return {error:'Wait '+Math.ceil(wait/1000)+' seconds before spawning again.'};
  }
  if(group&&(world(db).spawns[group]||world(db).battles[group]))return {error:'This group already has a spawn or battle.'};
  if(p.activeEncounter||p.pendingRecruit)return {error:'Finish your current encounter first.'};
  if(!isStaff&&!p.dragons?.some(d=>p.party?.includes(d.id)&&d.hp>0))return {error:'No healthy dragon.'};
  const funds=checkDragonSpawnFunds(p);if(funds.error)return funds;
  const regions=Object.keys(REGIONS);
  const region=p.region&&REGIONS[p.region]?p.region:regions[randomInt(regions.length)];
  let encounter=generateWild(region,0,!!db.wildMode);
  if(selectedInfo){
   const classEntry=Object.entries(DRAGON_CLASSES).find(([key,d])=>key===selectedInfo.dragonClass||d.label.toLowerCase()===String(selectedInfo.dragonClass).toLowerCase());
   const dragonClass=classEntry?.[1];
   const level=Math.max(1,Math.min(30,p.dragons?.[0]?.level||1)),hp=24+level*9;
   encounter={...encounter,id:randomUUID(),species:selectedInfo.species,dragonClass:dragonClass?.label||selectedInfo.dragonClass||'Unknown',emoji:dragonClass?.emoji||'🐉',level,hp,maxHp:hp,attack:4+level*2,rarity:selectedInfo.rarity||'Rare',region,createdAt:now};
  }
  if(group){if(!createSpawn(db,group,encounter,sender,true))return {error:'Group is busy.'};}
  else p.activeEncounter=encounter;
  const fee=chargeDragonSpawn(p);const creatorPayment=creditCreatorRevenue(db,DRAGON_SPAWN_FEE,'dragon-spawn');setCooldown(p,'spawn',60000,now,'lastSpawnAt');
  if(isStaff)logStaff(db,phone,'spawndragon',encounter.species);
  return {encounter,balance:fee.balance,creatorPayment,isStaff,selected:Boolean(selectedInfo),wildMode:!!db.wildMode};
 });
 if(r.error)return reply(r.error);
 const e=r.encounter;
 const caption='🐉 *A WILD '+e.species+' HAS APPEARED!*\n\n'+(e.emoji||'🐉')+' Class: '+(e.dragonClass||'Unknown')+'\n💠 Rarity: '+(e.rarity||'Unknown')+'\n📈 Level: '+e.level+'\n🌍 Region: '+(e.region||'Unknown')+'\n💰 Spawn fee: '+DRAGON_SPAWN_FEE.toLocaleString('en-US')+' Berries\n\nUse *'+prefix+'catch* to catch this dragon.';
 try{const artwork=await getDragonArtwork(e);return await sock.sendMessage(message.key.remoteJid,{image:artwork,caption},{quoted:message});}
 catch(error){console.error('[dragon-artwork] Spawn image failed:',error?.message||error);return reply(caption+'\n\n_(Artwork unavailable. Check the OpenAI API configuration.)_');}
}};