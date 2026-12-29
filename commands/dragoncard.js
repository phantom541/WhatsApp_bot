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
 try{art=await artworkFor(dragon.species,meta.bestiaryId);if(art)art=await sharp(art).rotate().resize({width:1100,height:1100,fit:'contain',background:{r:8,g:12,b:24,alpha:1}}).png().toBuffer();}catch(error){console.error('Dragon card artwork read failed:',error?.message||error);art=null;}
 if(!art){
  const fallback='<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1100"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#202b46"/><stop offset="1" stop-color="#080c18"/></linearGradient></defs><rect width="1100" height="1100" fill="url(#b)"/><text x="550" y="500" text-anchor="middle" font-family="Arial" font-size="48" fill="#e7eaff">'+esc(dragon.species)+'</text><text x="550" y="580" text-anchor="middle" font-family="Arial" font-size="28" fill="#aab8d8">Artwork unavailable</text></svg>';
  art=await sharp(Buffer.from(fallback)).png().toBuffer();
 }
 const caption='🐉 *'+clean(dragon.species)+'*\n'+(owned?'👤 YOUR DRAGON':'📖 BESTIARY SPECIES')+' • '+clean(dragon.dragonClass||dragon.element||meta.dragonClass)+' CLASS\n💠 RARITY  /  '+clean(dragon.rarity||meta.rarity)+' • TIER '+(dragon.powerTier||meta.powerTier)+'/5\n📈 LEVEL  /  '+(dragon.level||5)+' • XP '+(dragon.xp||0)+'\n\n📊 *COMBAT STATS*\n❤️ HP  /  '+(dragon.hp??dragon.maxHp??'?')+' / '+(dragon.maxHp??dragon.hp??'?')+'\n⚔️ ATTACK  /  '+(dragon.attack??'?')+'\n🛡️ DEFENCE  /  '+(dragon.defense??'?')+'\n⚡ SPEED  /  '+(dragon.speed??'?')+'\n✨ ABILITY  /  '+clean(dragon.ability||meta.ability||'Class technique')+'\n\n⚔️ *MOVES*\n'+moves.map((m,i)=>(i+1)+'. '+clean(m.name||m[0])+' • PWR '+(m.power??m[1]??'?')+' • ACC '+(m.accuracy??m[2]??'?')+'%').join('\n')+'\n\n⌬ BESTIARY #'+meta.bestiaryId+' / '+ALL_DRAGON_SPECIES.length;
 return {image:art,caption};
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
