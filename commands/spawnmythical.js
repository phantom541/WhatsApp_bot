import {randomInt,randomUUID} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {MYTHICALS,mythicalInfo} from '../lib/mythicals.js';
import {dragonProfile,combatStats} from '../lib/dragon-combat-profile.js';
import {groupId,world,createSpawn} from '../lib/world-events.js';
import {sendMythicalArtwork} from '../lib/mythical-artwork.js';

export default {
 name:'spawnmythical',
 aliases:['spawnmyth','mythicalspawn'],
 description:'Creator-only manual spawn of a Mythical dragon',
 async execute({sender,reply,args,phone,prefix,message,sock}){
  const requested=args.join(' ').trim();
  const group=groupId(message?.key?.remoteJid);
  const r=await updateDatabase(db=>{
   const role=roleOf(db,phone);
   if(role!=='creator')return {error:'⛔ Only the Creator can manually spawn a Mythical dragon.'};
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   const myth=requested?mythicalInfo(requested):MYTHICALS[randomInt(MYTHICALS.length)];
   if(!myth)return {error:'Unknown Mythical: '+requested+'. Use '+prefix+'mythicals.'};
   if(group&&(world(db).spawns[group]||world(db).battles[group]))return {error:'This group already has a spawn or battle.'};
   if(!group&&p.activeEncounter)return {error:'Finish your current encounter first.'};
   const level=100;
   const stats=combatStats(myth.species,myth.dragonClass,level,5);
   const profile=dragonProfile(myth.species,myth.dragonClass);
   const encounter={
    id:randomUUID(),species:myth.species,dragonClass:myth.classMeta.label,classes:[myth.dragonClass],
    isAlpha:false,mythical:true,mythicalClass:myth.mythicalClass,mythicalWeakness:myth.weakness,
    mythicalResist:myth.passive.resist,ability:myth.ability,emoji:'🌟',level,
    hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
    armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,
    jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,
    explorerEstimated:stats.explorerEstimated,role:profile.role,combatType:profile.type,
    rarity:myth.rarity,region:p.region||'berk',powerTier:5,origin:myth.origin,mythicalTopMoves:true,createdAt:Date.now()
   };
   if(group){if(!createSpawn(db,group,encounter,sender,true))return {error:'Group is busy.'};}
   else p.activeEncounter=encounter;
   logStaff(db,phoneDigits(phone),'spawnmythical',myth.species+' Lv'+level+(group?' in group':' in private chat'));
   return {encounter,group};
  });
  if(r.error)return reply(r.error);
  const e=r.encounter;
  const caption='🌟 *A MYTHICAL HAS APPEARED!* 🌟\n\n'+
   '✧ *'+e.species+'*\n'+
   'Class: '+e.mythicalClass+'\n'+
   'Theme: '+mythicalInfo(e.species).theme+'\n'+
   'Level: '+e.level+'  •  Rarity: '+e.rarity+'\n'+
   'Region: '+(e.region||'Unknown')+'\n\n'+
   'Passive: '+e.ability+'\n\n'+
   'Use *'+prefix+'catch* to battle it.'+
   (r.group?'':' (Private encounter)');
  if(sock&&message){
   try{if(await sendMythicalArtwork(sock,message.key.remoteJid,e.species,caption,message))return;}
   catch(error){console.error('[mythical-artwork] Spawn image failed:',error?.message||error);}
  }
  return reply(caption);
 }
};
