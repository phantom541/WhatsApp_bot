import {updateDatabase} from '../lib/database.js';
import {addDragon} from '../lib/collection.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {CAPTURE_TOOLS,captureChance} from '../lib/capture.js';
import {inventoryCount,consumeItem} from '../lib/items.js';
import {normalizeDragonName} from '../lib/dragons.js';
import {recordQuest} from '../lib/quests.js';
import {recordReputation} from '../lib/reputation.js';
import {recordGuildEvent,guildEventLines} from '../lib/guild-progression.js';
import {randomInt} from 'node:crypto';
import {recordMythicalAcquisition} from '../lib/mythicals.js';
const RELEASE_WORDS=['release','free','letgo','skip','no','ignore'];
export default {name:'capture',aliases:['catchdefeated'],requiresStarter:true,description:'Catch a defeated wild dragon with a Mart supply, or release it',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase().replace(/[-_ ]/g,'');
 if(RELEASE_WORDS.includes(action)){
  const released=await updateDatabase(db=>{
   const p=db.players[sender],e=p.pendingCapture;
   if(!e)return {error:'No defeated wild dragon is waiting. Defeat one first.'};
   p.pendingCapture=null;
   return {species:e.species};
  });
  return reply(released.error||'🕊️ You let '+released.species+' go. It is free, and you can hunt again.');
 }
 const normalized=args.map(x=>String(x).toLowerCase().replace(/[-_ ]/g,'')),toolIndex=normalized.findIndex(x=>CAPTURE_TOOLS[x]),tool=toolIndex>=0?normalized[toolIndex]:'';
 const name=args.filter((_,i)=>i!==toolIndex).join(' ').trim();
 if(!tool)return reply('Usage: '+prefix+'capture <item name> to catch the defeated dragon, or '+prefix+'capture release to let it go.');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],e=p.pendingCapture;if(!e)return {error:'No defeated wild dragon waiting to be caught. Defeat one first.'};
  if(name&&normalizeDragonName(name)!==normalizeDragonName(e.species))return {error:'The defeated dragon waiting is '+e.species+'.'};
  if(!inventoryCount(p,tool))return {error:'You do not own '+tool+'. Buy capture supplies from '+prefix+'mart 3.'};
  if(!consumeItem(p,tool))return {error:'Could not use that capture supply.'};
  e.captureTool=tool;const chance=captureChance(e);
  if(randomInt(100)>=chance){p.pendingCapture=null;return {failed:true,chance,species:e.species};}
  const d=createCapturedDragon(e);if(!d)return {error:'Could not create the captured dragon.'};
  if(d.mythical)recordMythicalAcquisition(d,'natural-capture',sender);
  const location=addDragon(p,d);p.pendingCapture=null;p.wildCatches=(Number(p.wildCatches)||0)+1;recordQuest(p,'catch');recordReputation(p,'capture');const guildEvent=recordGuildEvent(db,sender,'capture');return {caught:true,species:d.species,location,chance,guildEvent};
 });
 if(r.error)return reply(r.error);
 if(r.failed)return reply('🪤 *CAPTURE FAILED*\n'+r.species+' escaped your capture attempt. ('+r.chance+'% chance)\nNext time, try a stronger Mart supply.');
 const lines=['🎉 *CAPTURE SUCCESS!*','🐉 '+r.species+' added to your '+r.location+'.','Capture chance: '+r.chance+'%.',...guildEventLines(r.guildEvent)];
 return reply(lines.join('\n'));
}};
