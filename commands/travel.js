import {updateDatabase} from '../lib/database.js';
import {REGIONS} from '../lib/regions.js';
import {readFile,readdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const regionImages=join(dirname(fileURLToPath(import.meta.url)),'..','assets','regions');
const imageExtensions=new Set(['.png','.jpg','.jpeg','.webp']);

export default {
 name:'travel',
 requiresStarter:true,
 description:'Travel to any hunting region',
 async execute({sender,reply,args,prefix,sock,message}){
  const key=(args[0]||'').toLowerCase();
  if(key!=='random'&&!REGIONS[key])return reply('Use '+prefix+'travel random or a region key shown in '+prefix+'regions.');

  const result=await updateDatabase(db=>{
   const p=db.players[sender];
   if(!p)return 'Register first with '+prefix+'register.';
   if(p.activeEncounter||p.pendingRecruit)return 'Finish the current encounter first.';
   p.region=key==='random'?null:key;
   return key==='random'
    ?'🎲 Your hunts now choose a random region.'
    :'🗺️ You travelled to '+REGIONS[key].name+'. Your future hunts will use this region. Change region anytime with '+prefix+'travel <region> or '+prefix+'travel random.';
  });

  if(key==='random')return reply(result);

  try{
   const folder=join(regionImages,key);
   const files=await readdir(folder);
   const imageName=files.find(name=>name.toLowerCase()==='region.png')
    ||files.find(name=>imageExtensions.has(name.slice(name.lastIndexOf('.')).toLowerCase()));
   if(!imageName)return reply(result+'\n\n🖼️ No region image found in assets/regions/'+key+'/');
   const image=await readFile(join(folder,imageName));
   return sock.sendMessage(message.key.remoteJid,{image,caption:result},{quoted:message});
  }catch(error){
   if(error.code==='ENOENT')return reply(result+'\n\n🖼️ No region image found in assets/regions/'+key+'/');
   throw error;
  }
 }
};
