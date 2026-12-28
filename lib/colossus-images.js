import {access,readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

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

const xml=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');

export function colossusImagePath(beast){
 const id=beast?.colossusId||beast?.id;
 const file=IMAGE_NAMES[id];
 return file?join(ROOT,file):null;
}

async function makeColossusCard(beast,artwork){
 const image=artwork
  ? '<image href="data:image/png;base64,'+artwork.toString('base64')+'" x="64" y="250" width="500" height="720" preserveAspectRatio="xMidYMid meet"/>'
  : '<text x="314" y="610" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" fill="#c4b5fd">ARTWORK UNAVAILABLE</text>';
 const stats=[
  ['HEALTH',beast.hp,'❤️',610,390],
  ['ATTACK',beast.attack,'⚔️',875,390],
  ['DEFENCE',beast.defense,'🛡️',610,590],
  ['SPEED',beast.speed,'⚡',875,590]
 ];
 const statMarkup=stats.map(([label,value,icon,x,y])=>
  '<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="23" font-weight="bold" fill="#c9b8ff">'+icon+' '+label+'</text><text x="'+x+'" y="'+(y+58)+'" font-family="Arial,sans-serif" font-size="48" font-weight="bold" fill="#ffffff">'+xml(value)+'</text>'
 ).join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1120" viewBox="0 0 1200 1120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1428"/><stop offset=".55" stop-color="#211832"/><stop offset="1" stop-color="#432052"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34264e"/><stop offset="1" stop-color="#19182e"/></linearGradient></defs><rect width="1200" height="1120" fill="url(#bg)"/><rect x="24" y="24" width="1152" height="1072" rx="30" fill="none" stroke="#a995e6" stroke-width="3"/><text x="64" y="88" font-family="Arial,sans-serif" font-size="27" font-weight="bold" letter-spacing="3" fill="#c9b8ff">✧ COCO  /  COLOSSUS ARCHIVE ✧</text><text x="64" y="166" font-family="Arial,sans-serif" font-size="48" font-weight="bold" fill="#ffffff">'+xml(beast.species||beast.name)+'</text><text x="66" y="214" font-family="Arial,sans-serif" font-size="25" fill="#d9d5ed">UNIQUE EXISTENCE  •  LEVEL '+xml(beast.level||100)+'  •  '+xml(String(beast.type||'UNKNOWN').toUpperCase())+' TYPE</text><rect x="52" y="244" width="524" height="750" rx="24" fill="url(#panel)" stroke="#8064c9" stroke-opacity=".65" stroke-width="2"/>'+image+'<rect x="598" y="244" width="550" height="750" rx="24" fill="url(#panel)" stroke="#8064c9" stroke-opacity=".65" stroke-width="2"/><text x="638" y="310" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#c9b8ff">COMBAT ATTRIBUTES</text>'+statMarkup+'<rect x="638" y="760" width="470" height="164" rx="18" fill="#211b37" stroke="#8064c9" stroke-opacity=".5"/><text x="672" y="814" font-family="Arial,sans-serif" font-size="22" fill="#c9b8ff">THREAT CLASS</text><text x="672" y="864" font-family="Arial,sans-serif" font-size="32" font-weight="bold" fill="#ffffff">COLOSSUS / WORLD ANOMALY</text><text x="64" y="1048" font-family="Arial,sans-serif" font-size="23" fill="#c4b5fd">⌬ HUNTER DATABASE  /  SCAN COMPLETE</text></svg>';
 return sharp(Buffer.from(svg,'utf8')).png().toBuffer();
}

export async function sendColossusMessage(sock,jid,beast,caption,quoted){
 let artwork=null;
 const path=colossusImagePath(beast);
 if(path){
  try{
   await access(path);
   artwork=await readFile(path);
  }catch(error){
   console.error('Colossus image unavailable:',path,error?.message||error);
  }
 }
 try{
  const card=await makeColossusCard(beast,artwork);
  return sock.sendMessage(jid,{image:card,caption},{quoted});
 }catch(error){
  console.error('Colossus stats-card rendering failed:',error?.message||error);
  if(artwork)return sock.sendMessage(jid,{image:artwork,caption},{quoted});
  return sock.sendMessage(jid,{text:caption+'\\n🖼️ Artwork and stats-card rendering unavailable on this server.'},{quoted});
 }
}
