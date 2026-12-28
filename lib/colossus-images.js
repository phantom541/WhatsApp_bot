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
 const tones={
  shadow:{a:'#b7a0ff',b:'#563b9d',c:'#100c22'},
  steel:{a:'#b9d4e8',b:'#536f91',c:'#0b1728'},
  tide:{a:'#48dfff',b:'#126f9e',c:'#061b2b'},
  storm:{a:'#ffe16b',b:'#8a6c24',c:'#211b08'},
  earth:{a:'#e5bd79',b:'#8a5428',c:'#211407'},
  mystery:{a:'#e0a5ff',b:'#793c9d',c:'#1e0d2b'}
 };
 const tone=tones[String(beast.type||'').toLowerCase()]||tones.shadow;
 const image=artwork
  ? '<image href="data:image/png;base64,'+artwork.toString('base64')+'" x="66" y="252" width="500" height="700" preserveAspectRatio="xMidYMid slice"/>'
  : '<text x="316" y="600" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" fill="#d5c8f5">ARTWORK NOT UPLOADED</text>';
 const stats=[
  ['HEALTH',beast.hp,'♥',620,390],
  ['ATTACK',beast.attack,'⚔',880,390],
  ['DEFENCE',beast.defense,'⬡',620,565],
  ['SPEED',beast.speed,'ϟ',880,565]
 ];
 const statMarkup=stats.map(([label,value,icon,x,y])=>
  '<rect x="'+x+'" y="'+(y-42)+'" width="232" height="144" rx="18" fill="#10182b" stroke="'+tone.a+'" stroke-opacity=".38"/><text x="'+(x+20)+'" y="'+y+'" font-family="Arial,sans-serif" font-size="19" font-weight="bold" fill="'+tone.a+'">'+icon+' '+label+'</text><text x="'+(x+20)+'" y="'+(y+58)+'" font-family="Arial,sans-serif" font-size="47" font-weight="bold" fill="#ffffff">'+xml(value)+'</text>'
 ).join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1120" viewBox="0 0 1200 1120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+tone.c+'"/><stop offset=".52" stop-color="#11172b"/><stop offset="1" stop-color="#080c18"/></linearGradient><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#050914" stop-opacity="0"/><stop offset="1" stop-color="#050914" stop-opacity=".96"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#26314b"/><stop offset="1" stop-color="#11182a"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="12"/></filter><clipPath id="portrait"><rect x="66" y="252" width="500" height="700" rx="24"/></clipPath></defs><rect width="1200" height="1120" fill="url(#bg)"/><circle cx="1080" cy="105" r="200" fill="'+tone.a+'" opacity=".08" filter="url(#glow)"/><rect x="22" y="22" width="1156" height="1076" rx="32" fill="none" stroke="'+tone.a+'" stroke-width="3"/><rect x="34" y="34" width="1132" height="1052" rx="25" fill="none" stroke="#ffffff" stroke-opacity=".08"/><text x="64" y="88" font-family="Arial,sans-serif" font-size="25" font-weight="bold" letter-spacing="4" fill="'+tone.a+'">COCO  /  COLOSSUS ARCHIVE</text><text x="64" y="166" font-family="Arial,sans-serif" font-size="49" font-weight="bold" fill="#ffffff">'+xml(beast.species||beast.name)+'</text><rect x="64" y="188" width="290" height="38" rx="19" fill="'+tone.b+'"/><text x="209" y="214" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="bold" letter-spacing="2" fill="#ffffff">WORLD ANOMALY</text><text x="1136" y="214" text-anchor="end" font-family="Arial,sans-serif" font-size="20" fill="#d9e1f5">LEVEL '+xml(beast.level||100)+'  •  '+xml(String(beast.type||'UNKNOWN').toUpperCase())+' TYPE</text><g clip-path="url(#portrait)">'+image+'<rect x="66" y="252" width="500" height="700" fill="url(#shade)"/></g><rect x="66" y="252" width="500" height="700" rx="24" fill="none" stroke="'+tone.a+'" stroke-width="3"/><path d="M88 282h75M88 282v75M544 282h-75M544 282v75M88 922h75M88 922v-75M544 922h-75M544 922v-75" fill="none" stroke="'+tone.a+'" stroke-width="4"/><text x="96" y="866" font-family="Arial,sans-serif" font-size="18" letter-spacing="3" fill="'+tone.a+'">UNIQUE EXISTENCE</text><text x="96" y="908" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#ffffff">COLOSSUS CLASS</text><rect x="594" y="252" width="540" height="700" rx="24" fill="url(#panel)" stroke="'+tone.a+'" stroke-opacity=".55" stroke-width="2"/><text x="630" y="314" font-family="Arial,sans-serif" font-size="26" font-weight="bold" letter-spacing="2" fill="'+tone.a+'">COMBAT READOUT</text><text x="1098" y="314" text-anchor="end" font-family="Arial,sans-serif" font-size="17" fill="#aab6d2">SCAN / COMPLETE</text>'+statMarkup+'<rect x="620" y="752" width="488" height="158" rx="18" fill="#0c1427" stroke="'+tone.a+'" stroke-opacity=".35"/><text x="650" y="798" font-family="Arial,sans-serif" font-size="18" fill="'+tone.a+'" letter-spacing="2">THREAT CLASS</text><text x="650" y="850" font-family="Arial,sans-serif" font-size="30" font-weight="bold" fill="#ffffff">COLOSSUS / WORLD ANOMALY</text><text x="64" y="1038" font-family="Arial,sans-serif" font-size="21" letter-spacing="2" fill="'+tone.a+'">⌬ HUNTER DATABASE  /  SCAN COMPLETE</text><text x="1136" y="1038" text-anchor="end" font-family="Arial,sans-serif" font-size="17" fill="#8794b2">CLASSIFIED DOSSIER</text></svg>';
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
  return sock.sendMessage(jid,{text:caption+'\n🖼️ Artwork and stats-card rendering unavailable on this server.'},{quoted});
 }
}
