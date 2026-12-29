import {readFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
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
export function colossusImagePath(beast){const id=beast?.colossusId||beast?.id;return IMAGE_NAMES[id]?join(ROOT,IMAGE_NAMES[id]):null;}
export async function sendColossusMessage(sock,jid,beast,caption,quoted){
 const path=colossusImagePath(beast);
 if(path){try{return await sock.sendMessage(jid,{image:await readFile(path),caption},{quoted});}catch(error){console.error('Colossus artwork unavailable:',path,error?.message||error);}}
 return sock.sendMessage(jid,{text:caption+'\\n🖼️ Colossus artwork is not available on this server.'},{quoted});
}
