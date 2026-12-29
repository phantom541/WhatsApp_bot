import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const IMAGE_EXT=/\.(?:png|jpe?g|webp)$/i;
const normalized=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');

async function imageFiles(folder){
 try{return (await readdir(folder)).filter(file=>IMAGE_EXT.test(file)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}));}
 catch(error){if(error.code==='ENOENT')return [];throw error;}
}

async function readFirst(folder,files){
 for(const file of files){
  try{return await readFile(join(folder,file));}
  catch(error){if(error.code!=='ENOENT')throw error;}
 }
 return null;
}

export async function findCustomGateImage(key,assetsRoot){
 const folder=join(assetsRoot,'dungeon_gates',key);
 const files=await imageFiles(folder);
 const preferred=['gate.png','gate.jpg','gate.jpeg','gate.webp'];
 const ordered=[...preferred.filter(name=>files.includes(name)),...files.filter(name=>!preferred.includes(name))];
 return readFirst(folder,ordered);
}

export async function findCustomBossImage(key,assetsRoot){
 const folder=join(assetsRoot,'custom_dungeon_content',key,'boss');
 const files=await imageFiles(folder);
 if(!files.length)return null;
 const preferred=['boss.png','boss.jpg','boss.jpeg','boss.webp','boss_card.png','boss_card.jpg','boss_card.jpeg','boss_card.webp'];
 const ordered=[...preferred.filter(name=>files.includes(name)),...files.filter(name=>!preferred.includes(name))];
 return readFirst(folder,ordered);
}

export async function findCustomMonsterImage(key,enemy,floor,assetsRoot){
 const folder=join(assetsRoot,'custom_dungeon_content',key,'monsters');
 const files=await imageFiles(folder);
 if(!files.length)return null;
 const species=normalized(enemy?.species);
 const exact=files.find(file=>{
  const stem=file.replace(IMAGE_EXT,'').replace(/^(?:gate\d+_)?\d+_/i,'');
  return normalized(stem)===species;
 });
 if(exact)return readFirst(folder,[exact]);
 const target=Number(floor);
 if(!Number.isInteger(target)||target<1)return null;
 const floorMatch=new RegExp('^(?:gate\\d+_)?0*'+target+'_','i');
 const matches=files.filter(file=>floorMatch.test(file));
 return readFirst(folder,matches);
}
