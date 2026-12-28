import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {dragonSpeciesInfo,DRAGON_CLASSES} from '../lib/dragons.js';
import {REGIONS} from '../lib/regions.js';
import {randomUUID} from 'node:crypto';
import {logStaff,staffState} from '../lib/admin.js';
import {groupId,world,createSpawn} from '../lib/world-events.js';
import {checkDragonSpawnFunds,chargeDragonSpawn,DRAGON_SPAWN_FEE} from '../lib/spawn-fee.js';
export default {name:'staffspawn',description:'Create a named wild encounter',async execute({sender,phone,reply,args,prefix,message}){
 const requested=args.join(' ').trim();
 const info=dragonSpeciesInfo(requested);
 if(!info)return reply('Unknown dragon: '+(requested||'(missing name)')+'. Use the exact species name, for example *Night Fury*, *Gronckle*, or *Skrill*.\nUsage: '+prefix+'staffspawn dragon-name');
 const classEntry=Object.entries(DRAGON_CLASSES).find(([key,d])=>key===info.dragonClass||d.label.toLowerCase()===String(info.dragonClass).toLowerCase());
 const found={species:info.species,dragonClass:classEntry?.[1]||{label:info.dragonClass||'Unknown',emoji:'🐉'}};
 const group=groupId(message?.key?.remoteJid);
 const r=await updateDatabase(db=>{
  staffState(db);
  const role=roleOf(db,phone);
  if(roleRank(role)<1)return {error:'Bot staff only.'};
  const p=db.players[sender];if(!p)return {error:'Register first.'};
  const now=Date.now();
  if(role==='officer'){
   const wait=60000-(now-(p.lastSpawnAt||0));
   if(wait>0)return {error:'Wait '+Math.ceil(wait/1000)+' seconds before spawning again.'};
  }
  if(group&&(world(db).spawns[group]||world(db).battles[group]))return {error:'Another spawn or battle is already active in this group.'};
  if(p.activeEncounter||p.pendingRecruit)return {error:'Finish the current encounter.'};
  const funds=checkDragonSpawnFunds(p);if(funds.error)return funds;
  const level=Math.max(1,Math.min(30,p.dragons?.[0]?.level||1)),hp=24+level*9;
  const encounter={id:randomUUID(),species:found.species,dragonClass:found.dragonClass.label,emoji:found.dragonClass.emoji,level,hp,maxHp:hp,attack:4+level*2,rarity:'Rare',region:p.region&&REGIONS[p.region]?p.region:'berk',createdAt:now};
  if(group){if(!createSpawn(db,group,encounter,sender,true))return {error:'Group busy.'};}else p.activeEncounter=encounter;
  const fee=chargeDragonSpawn(p);p.lastSpawnAt=now;
  logStaff(db,phone,'staffspawn',found.species);
  return {species:found.species,level,balance:fee.balance};
 });
 return reply(r.error||'Wild dragon: '+r.species+' (Lv '+r.level+').\n💸 Spawn fee: '+DRAGON_SPAWN_FEE.toLocaleString('en-US')+' coins | Pouch: '+r.balance.toLocaleString('en-US')+'.\nUse '+prefix+'catch or '+prefix+'battle.');
}};