import {updateDatabase} from '../lib/database.js';
import {addDragon} from '../lib/collection.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {CAPTURE_TOOLS,captureChance} from '../lib/capture.js';
import {inventoryCount,consumeItem} from '../lib/items.js';
import {normalizeDragonName} from '../lib/dragons.js';
import {randomInt} from 'node:crypto';
export default {name:'capture',aliases:['catchdefeated'],requiresStarter:true,description:'Use a Mart capture supply to catch a defeated wild dragon',async execute({sender,reply,args,prefix}){
 const name=args.slice(0,-1).join(' ').trim(),tool=(args.at(-1)||'').toLowerCase().replace(/[-_ ]/g,'');
 if(!name||!CAPTURE_TOOLS[tool])return reply('Usage: '+prefix+'capture <defeated dragon name> <basicnet|strongnet|masternet|bait|rarebait|sleepdust|calmingherb>');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],e=p.pendingCapture;if(!e)return {error:'No defeated wild dragon waiting to be caught. Defeat one first.'};
  if(normalizeDragonName(name)!==normalizeDragonName(e.species))return {error:'The defeated dragon waiting is '+e.species+'.'};
  if(!inventoryCount(p,tool))return {error:'You do not own '+tool+'. Buy capture supplies from '+prefix+'mart 3.'};
  if(!consumeItem(p,tool))return {error:'Could not use that capture supply.'};
  e.captureTool=tool;const chance=captureChance(e);
  if(randomInt(100)>=chance){p.pendingCapture=null;return {failed:true,chance,species:e.species};}
  const d=createCapturedDragon(e);if(!d)return {error:'Could not create the captured dragon.'};
  const location=addDragon(p,d);p.pendingCapture=null;return {caught:true,species:d.species,location,chance};
 });
 if(r.error)return reply(r.error);
 if(r.failed)return reply('🪤 *CAPTURE FAILED*\n'+r.species+' escaped your capture attempt. ('+r.chance+'% chance)\nNext time, try a stronger Mart supply.');
 return reply('🎉 *CAPTURE SUCCESS!*\n🐉 '+r.species+' added to your '+r.location+'.\nCapture chance: '+r.chance+'%.');
}};
