import {access,readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..','assets','colossi');
const IMAGE_NAMES=Object.freeze({
 lycagon:'Lycanon_ The Nightslayer Colossus.png',
 wethermon:'Wethermon, Guardian of the Floating Ruins.png',
 ctarnidd:'Colossus of the Neon Abyss.png',
 siegwurm:'siegwurm_colossus.png',
 goldhuneenay:'goldhuneenay_colossus.png',
 orchestra:'orchestra_colossus.png',
 death:'death_the_wolf_colossus.png'
});

export function colossusImagePath(beast){
 const id=beast?.colossusId||beast?.id;
 const file=IMAGE_NAMES[id];
 return file?join(ROOT,file):null;
}

export async function sendColossusMessage(sock,jid,beast,caption,quoted){
 const path=colossusImagePath(beast);
 if(path){
  try{
   await access(path);
   const image=await readFile(path);
   return sock.sendMessage(jid,{image,caption},{quoted});
  }catch(error){
   console.error('Colossus image unavailable:',path,error?.message||error);
  }
 }
 return sock.sendMessage(jid,{text:caption+'\\n🖼️ Image file unavailable on this server.'},{quoted});
}
