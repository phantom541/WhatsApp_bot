import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {readDatabase} from '../lib/database.js';
import {ALL_DRAGON_SPECIES,dragonSpeciesInfo,normalizeDragonName} from '../lib/dragons.js';
import {dragonProfile,combatStats} from '../lib/dragon-combat-profile.js';
import {speciesMoves} from '../lib/moves.js';
import {starterImageFilename} from '../lib/starter-images.js';

const clean=value=>String(value??'').replace(/[\r\n*_~`]/g,'').slice(0,90);
const slug=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');

async function artworkFor(species,bestiaryId){
 const prefix=String(bestiaryId).padStart(3,'0')+'-'+slug(species);
 const candidates=['webp','png','jpg','jpeg'].map(ext=>join(process.cwd(),'public','assets','dragons',prefix+'.'+ext));
 for(const path of candidates){try{return await readFile(path);}catch(error){if(error.code!=='ENOENT')throw error;}}
 const starterName=starterImageFilename(species);
 if(starterName){const starter=join(process.cwd(),'assets','starter_dragons',starterName);try{return await readFile(starter);}catch(error){if(error.code!=='ENOENT')throw error;}}
 return null;
}

async function renderCard(dragon,meta,owned){
 const moves=(Array.isArray(dragon.moves)&&dragon.moves.length?dragon.moves:speciesMoves(dragon)).slice(0,4);
 let art=null;
 try{art=await artworkFor(dragon.species,meta.bestiaryId);if(art)art=await sharp(art).png().toBuffer();}catch(error){console.error('Dragon card artwork read failed:',error?.message||error);art=null;}
 const cls=String(dragon.dragonClass||dragon.element||meta.dragonClass||'mystery').toLowerCase();
 const palette=cls.includes('strike')?{a:'#ff8b74',b:'#a93d4a',c:'#2b0d1c'}:cls.includes('stoker')?{a:'#ffc16d',b:'#b95a28',c:'#2d1408'}:cls.includes('boulder')?{a:'#b6d69a',b:'#527c4d',c:'#102116'}:cls.includes('tidal')?{a:'#65e5ff',b:'#236aab',c:'#071b32'}:{a:'#c7a5ff',b:'#6545a8',c:'#160e2d'};
 const artMarkup=art?'<image href="data:image/png;base64,'+art.toString('base64')+'" x="66" y="252" width="500" height="700" preserveAspectRatio="xMidYMid slice"/>':'<text x="316" y="600" text-anchor="middle" font-family="Arial,sans-serif" font-size="27" fill="#d5c8f5">ARTWORK NOT UPLOADED</text>';
 const stat=(label,value,x,y,icon)=>'<rect x="'+x+'" y="'+y+'" width="232" height="142" rx="18" fill="#10182b" stroke="'+palette.a+'" stroke-opacity=".38"/><text x="'+(x+20)+'" y="'+(y+38)+'" font-family="Arial,sans-serif" font-size="19" font-weight="bold" fill="'+palette.a+'">'+icon+' '+label+'</text><text x="'+(x+20)+'" y="'+(y+100)+'" font-family="Arial,sans-serif" font-size="43" font-weight="bold" fill="#ffffff">'+esc(value)+'</text>';
 const moveRows=moves.map((move,i)=>'<rect x="620" y="'+(800+i*43)+'" width="492" height="38" rx="10" fill="'+(i%2?'#151b31':'#1c2440')+'" stroke="'+palette.a+'" stroke-opacity=".16"/><text x="640" y="'+(826+i*43)+'" font-family="Arial,sans-serif" font-size="19" font-weight="bold" fill="#f4f2ff">'+(i+1)+'. '+esc(move.name||move[0])+'</text><text x="1092" y="'+(826+i*43)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="16" fill="'+palette.a+'">'+(move.power??move[1]??'?')+' PWR  •  '+(move.accuracy??move[2]??'?')+'% ACC</text>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1120" viewBox="0 0 1200 1120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+palette.c+'"/><stop offset=".52" stop-color="#11172b"/><stop offset="1" stop-color="#080c18"/></linearGradient><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#050914" stop-opacity="0"/><stop offset="1" stop-color="#050914" stop-opacity=".96"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#26314b"/><stop offset="1" stop-color="#11182a"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="12"/></filter><clipPath id="portrait"><rect x="66" y="252" width="500" height="700" rx="24"/></clipPath></defs><rect width="1200" height="1120" fill="url(#bg)"/><circle cx="1080" cy="105" r="200" fill="'+palette.a+'" opacity=".08" filter="url(#glow)"/><rect x="22" y="22" width="1156" height="1076" rx="32" fill="none" stroke="'+palette.a+'" stroke-width="3"/><rect x="34" y="34" width="1132" height="1052" rx="25" fill="none" stroke="#ffffff" stroke-opacity=".08"/><text x="64" y="88" font-family="Arial,sans-serif" font-size="25" font-weight="bold" letter-spacing="4" fill="'+palette.a+'">COCO  /  DRAGON ARCHIVE</text><text x="64" y="166" font-family="Arial,sans-serif" font-size="49" font-weight="bold" fill="#ffffff">'+esc(dragon.species)+'</text><rect x="64" y="188" width="300" height="38" rx="19" fill="'+palette.b+'"/><text x="214" y="214" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="bold" letter-spacing="2" fill="#ffffff">'+(owned?'RIDER RECORD':'SPECIES DOSSIER')+'</text><text x="1136" y="214" text-anchor="end" font-family="Arial,sans-serif" font-size="20" fill="#d9e1f5">'+esc(dragon.dragonClass||dragon.element||meta.dragonClass)+' CLASS  •  '+esc(dragon.rarity||meta.rarity)+'</text><g clip-path="url(#portrait)">'+artMarkup+'<rect x="66" y="252" width="500" height="700" fill="url(#shade)"/></g><rect x="66" y="252" width="500" height="700" rx="24" fill="none" stroke="'+palette.a+'" stroke-width="3"/><path d="M88 282h75M88 282v75M544 282h-75M544 282v75M88 922h75M88 922v-75M544 922h-75M544 922v-75" fill="none" stroke="'+palette.a+'" stroke-width="4"/><text x="96" y="866" font-family="Arial,sans-serif" font-size="18" letter-spacing="3" fill="'+palette.a+'">BESTIARY ENTRY / '+meta.bestiaryId+'</text><text x="96" y="908" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#ffffff">LEVEL '+esc(dragon.level)+'  •  TIER '+esc(dragon.powerTier||meta.powerTier)+'/5</text><rect x="594" y="252" width="540" height="700" rx="24" fill="url(#panel)" stroke="'+palette.a+'" stroke-opacity=".55" stroke-width="2"/><text x="630" y="314" font-family="Arial,sans-serif" font-size="26" font-weight="bold" letter-spacing="2" fill="'+palette.a+'">COMBAT READOUT</text>'+stat('HEALTH',(dragon.hp??dragon.maxHp)+' / '+(dragon.maxHp??dragon.hp),620,350,'♥')+stat('ATTACK',dragon.attack,880,350,'⚔')+stat('DEFENCE',dragon.defense,620,510,'⬡')+stat('SPEED',dragon.speed,880,510,'ϟ')+'<rect x="620" y="690" width="492" height="76" rx="15" fill="#0c1427" stroke="'+palette.a+'" stroke-opacity=".35"/><text x="644" y="721" font-family="Arial,sans-serif" font-size="16" fill="'+palette.a+'" letter-spacing="2">SPECIAL ABILITY</text><text x="644" y="750" font-family="Arial,sans-serif" font-size="22" font-weight="bold" fill="#ffffff">'+esc(dragon.ability||meta.ability||'Class technique')+'</text><text x="64" y="1008" font-family="Arial,sans-serif" font-size="25" font-weight="bold" fill="#ffffff">⚡ EQUIPPED TECHNIQUES</text><text x="1136" y="1008" text-anchor="end" font-family="Arial,sans-serif" font-size="16" letter-spacing="2" fill="'+palette.a+'">MOVE MATRIX</text>'+moveRows+'<text x="64" y="1080" font-family="Arial,sans-serif" font-size="17" letter-spacing="2" fill="'+palette.a+'">COCO HUNTER DATABASE  /  '+ALL_DRAGON_SPECIES.length+' SPECIES</text></svg>';
 const image=await sharp(Buffer.from(svg)).png().toBuffer();
 const caption='✧ *COCO / DRAGON ARCHIVE* ✧\n\n🐉 *'+clean(dragon.species)+'*\n'+(owned?'👤 PLAYER DRAGON':'📖 SPECIES DOSSIER')+' • '+clean(dragon.dragonClass||dragon.element||meta.dragonClass)+' CLASS\n💠 RARITY  /  '+clean(dragon.rarity||meta.rarity)+' • TIER '+(dragon.powerTier||meta.powerTier)+'/5\n📈 LEVEL  /  '+(dragon.level||5)+' • XP '+(dragon.xp||0)+'\n\n📊 *COMBAT ATTRIBUTES*\n❤️ HP  /  '+(dragon.hp??dragon.maxHp)+' / '+(dragon.maxHp??dragon.hp)+'\n⚔️ ATTACK  /  '+dragon.attack+'\n🛡️ DEFENCE  /  '+dragon.defense+'\n⚡ SPEED  /  '+dragon.speed+'\n✨ ABILITY  /  '+clean(dragon.ability||meta.ability||'Class technique')+'\n\n⚔️ *EQUIPPED TECHNIQUES*\n'+moves.map((m,i)=>(i+1)+'. '+clean(m.name||m[0])+' • PWR '+(m.power??m[1]??'?')+' • ACC '+(m.accuracy??m[2]??'?')+'%').join('\n')+'\n\n⌬ BESTIARY #'+meta.bestiaryId+' / '+ALL_DRAGON_SPECIES.length;
 return {image,caption};
}
export async function sendDragonCardForDragon(dragon,sock,jid,message){
 const meta=dragonSpeciesInfo(dragon.species);
 if(!meta)throw new Error('Dragon species metadata is unavailable for '+dragon.species);
 const card=await renderCard(dragon,meta,true);
 return sock.sendMessage(jid,{image:card.image,caption:card.caption},{quoted:message});
}
export default {name:'dragoncard',aliases:['dc'],description:'Generate a visual card for any dragon species or owned dragon',async execute({sender,args,reply,sock,message,prefix}){
 const player=(await readDatabase()).players?.[sender];
 if(!player)return reply('Register first with '+prefix+'register.');
 const query=args.join(' ').trim();
 if(!query)return reply('Usage: '+prefix+'dragoncard Night Fury | '+prefix+'dragoncard owned 1');
 let dragon=null,owned=false,meta=null;
 const ownedMatch=/^(?:owned|collection)\s+#?(\d+)$/i.exec(query);
 if(ownedMatch){const index=Number(ownedMatch[1])-1;dragon=player.dragons?.[index]||null;owned=!!dragon;if(!dragon)return reply('That collection position does not exist.');meta=dragonSpeciesInfo(dragon.species);}
 else{
  const normalized=normalizeDragonName(query);
  const ownedDragon=player.dragons?.find(d=>normalizeDragonName(d.species)===normalized);
  meta=dragonSpeciesInfo(query);
  if(!meta&&ownedDragon)meta=dragonSpeciesInfo(ownedDragon.species);
  if(!meta)return reply('Dragon species not found. Check '+prefix+'allcreatures for the bestiary list.');
  dragon=ownedDragon||null;owned=!!dragon;
 }
 if(!dragon){
  const profile=dragonProfile(meta.species,meta.dragonClass);
  const stats=combatStats(meta.species,meta.dragonClass,5,meta.powerTier);
  const cls=meta.dragonClass;
  dragon={species:meta.species,dragonClass:cls,element:cls,level:5,xp:0,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,ability:profile.label,rarity:meta.rarity,powerTier:meta.powerTier,moves:speciesMoves({species:meta.species,dragonClass:cls,powerTier:meta.powerTier})};
 }
 const card=await renderCard(dragon,meta||dragonSpeciesInfo(dragon.species),owned);
 return sock.sendMessage(message.key.remoteJid,{image:card.image,caption:card.caption},{quoted:message});
}};
