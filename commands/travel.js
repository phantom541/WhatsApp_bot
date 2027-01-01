import {updateDatabase} from '../lib/database.js';
import {REGIONS} from '../lib/regions.js';
import {randomInt} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {canAccessRegionalSpawn} from '../lib/territories.js';

const regionImages=join(dirname(fileURLToPath(import.meta.url)),'..','assets','regions');
const imageExtensions=new Set(['.png','.jpg','.jpeg','.webp']);

async function findRegionImage(key){
 const folder=join(regionImages,key);
 const files=await readdir(folder);
 const imageName=files.find(name=>name.toLowerCase()==='region.png')
  ||files.filter(name=>imageExtensions.has(name.slice(name.lastIndexOf('.')).toLowerCase())).sort()[0];
 return imageName?readFile(join(folder,imageName)):null;
}

export default {
 name:'travel',
 requiresStarter:true,
 description:'Travel to any hunting region',
 async execute({sender,reply,args,prefix,sock,message}){
  const key=(args[0]||'').toLowerCase();
  if(key!=='random'&&!REGIONS[key])return reply('Use '+prefix+'travel random or a region key shown in '+prefix+'regions.');

  const destinationKey=key==='random'
   ?Object.keys(REGIONS)[randomInt(Object.keys(REGIONS).length)]
   :key;
  const destination=REGIONS[destinationKey];

  const result=await updateDatabase(db=>{
   const p=db.players[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   if(p.activeEncounter||p.pendingRecruit)return {error:'Finish the current encounter first.'};
   const access=canAccessRegionalSpawn(db,destinationKey,sender);if(!access.allowed)return {error:access.reason};
   p.region=destinationKey;
   const caption=key==='random'
    ?'🎲 *Random travel complete!*\n\n📍 Destination: *'+destination.name+'*\n🐉 Your future hunts and spawns will use this region.'
    :'🗺️ *Travel complete!*\n\n📍 Destination: *'+destination.name+'*\n🐉 Your future hunts and spawns will use this region.\n\nChange destination anytime with '+prefix+'travel <region> or '+prefix+'travel random.';
   return {caption};
  });

  if(result.error)return reply(result.error);

  try{
   const image=await findRegionImage(destinationKey);
   if(image)return sock.sendMessage(message.key.remoteJid,{image,caption:result.caption},{quoted:message});
  }catch(error){
   if(error.code!=='ENOENT')throw error;
  }
  return reply(result.caption+'\n\n🖼️ Region artwork is not available yet.');
 }
};
