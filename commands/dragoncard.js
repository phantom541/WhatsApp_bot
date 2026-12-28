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
 const artMarkup=art?'<image href="data:image/png;base64,'+art.toString('base64')+'" x="58" y="250" width="500" height="650" preserveAspectRatio="xMidYMid meet"/>':'<text x="308" y="560" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" fill="#c4b5fd">ARTWORK NOT UPLOADED</text>';
 const stat=(label,value,x,y,icon)=>'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="22" font-weight="bold" fill="#c9b8ff">'+icon+' '+label+'</text><text x="'+x+'" y="'+(y+52)+'" font-family="Arial,sans-serif" font-size="43" font-weight="bold" fill="#ffffff">'+esc(value)+'</text>';
 const moveRows=moves.map((move,i)=>'<rect x="620" y="'+(790+i*47)+'" width="510" height="40" rx="9" fill="'+(i%2?'#29213f':'#211c35')+'"/><text x="638" y="'+(818+i*47)+'" font-family="Arial,sans-serif" font-size="20" fill="#f1edff">'+(i+1)+'. '+esc(move.name||move[0])+'</text><text x="1110" y="'+(818+i*47)+'" text-anchor="end" font-family="Arial,sans-serif" font-size="18" fill="#c4b5fd">'+(move.power??move[1]??'?')+' PWR • '+(move.accuracy??move[2]??'?')+'% ACC</text>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1120" viewBox="0 0 1200 1120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10172d"/><stop offset=".55" stop-color="#241936"/><stop offset="1" stop-color="#422054"/></linearGradient><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34264e"/><stop offset="1" stop-color="#19182e"/></linearGradient></defs><rect width="1200" height="1120" fill="url(#bg)"/><rect x="24" y="24" width="1152" height="1072" rx="30" fill="none" stroke="#b5a0f0" stroke-width="4"/><text x="62" y="82" font-family="Arial,sans-serif" font-size="26" font-weight="bold" letter-spacing="2" fill="#c9b8ff">✧ COCO / DRAGON ARCHIVE ✧</text><text x="62" y="158" font-family="Arial,sans-serif" font-size="48" font-weight="bold" fill="#ffffff">'+esc(dragon.species)+'</text><text x="64" y="205" font-family="Arial,sans-serif" font-size="23" fill="#d9d5ed">'+esc(dragon.dragonClass||dragon.element||meta.dragonClass)+' CLASS • '+esc(dragon.rarity||meta.rarity)+' • '+(owned?'PLAYER RECORD':'SPECIES DOSSIER')+'</text><rect x="52" y="235" width="524" height="690" rx="22" fill="url(#panel)" stroke="#8064c9" stroke-opacity=".65" stroke-width="2"/>'+artMarkup+'<rect x="598" y="235" width="550" height="690" rx="22" fill="url(#panel)" stroke="#8064c9" stroke-opacity=".65" stroke-width="2"/><text x="632" y="290" font-family="Arial,sans-serif" font-size="27" font-weight="bold" fill="#c9b8ff">COMBAT ATTRIBUTES</text>'+stat('HEALTH',(dragon.hp??dragon.maxHp)+' / '+(dragon.maxHp??dragon.hp),638,360,'❤️')+stat('ATTACK',dragon.attack,890,360,'⚔️')+stat('DEFENCE',dragon.defense,638,520,'🛡️')+stat('SPEED',dragon.speed,890,520,'⚡')+'<text x="638" y="700" font-family="Arial,sans-serif" font-size="21" fill="#c9b8ff">LEVEL '+esc(dragon.level)+' • TIER '+esc(dragon.powerTier||meta.powerTier)+'/5</text><text x="638" y="744" font-family="Arial,sans-serif" font-size="20" fill="#e8e2f7">ABILITY  /  '+esc(dragon.ability||meta.ability||'Class technique')+'</text><text x="62" y="980" font-family="Arial,sans-serif" font-size="27" font-weight="bold" fill="#c9b8ff">EQUIPPED TECHNIQUES</text>'+moveRows+'<text x="62" y="1060" font-family="Arial,sans-serif" font-size="20" fill="#c4b5fd">BESTIARY #'+meta.bestiaryId+' / '+ALL_DRAGON_SPECIES.length+' • COCO HUNTER DATABASE</text></svg>';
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
