import {updateDatabase} from '../lib/database.js';
import {REGIONS} from '../lib/regions.js';
import {readFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const regionImages=join(dirname(fileURLToPath(import.meta.url)),'..','assets','regions');
export default {name:'travel',requiresStarter:true,description:'Travel to any hunting region',async execute({sender,reply,args,prefix,sock,message}){
 const key=(args[0]||'').toLowerCase();
 if(key!=='random'&&!REGIONS[key])return reply('Use '+prefix+'travel random or a region key shown in '+prefix+'regions.');
 const result=await updateDatabase(db=>{
  const p=db.players[sender];
  if(!p)return 'Register first with '+prefix+'register.';
  if(p.activeEncounter||p.pendingRecruit)return 'Finish the current encounter first.';
  p.region=key==='random'?null:key;
  return key==='random'?'🎲 Your hunts now choose a random region.':'🗺️ You travelled to '+REGIONS[key].name+'. Your future hunts will use this region. Change region anytime with '+prefix+'travel <region> or '+prefix+'travel random.';
 });
 if(key==='random')return reply(result);\n try{const image=await readFile(join(regionImages,key,'region.png'));return sock.sendMessage(message.key.remoteJid,{image,caption:result},{quoted:message});}\n catch(error){if(error.code!=='ENOENT')throw error;return reply(result+'\\n\\n🖼️ Add region artwork at assets/regions/'+key+'/region.png');}
}};
