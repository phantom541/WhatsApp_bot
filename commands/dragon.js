import {readDatabase} from '../lib/database.js';
import {describeDragon,dragonSpeciesInfo,dragonSpeciesById,normalizeDragonName,ALL_DRAGON_SPECIES} from '../lib/dragons.js';
import {ensureCollection} from '../lib/collection.js';
import {speciesLore} from '../lib/species-lore.js';
import {isMythicalSpecies} from '../lib/mythicals.js';
import {sendMythicalArtwork} from '../lib/mythical-artwork.js';
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,60);
const sameSpecies=(a,b)=>normalizeDragonName(a)===normalizeDragonName(b)||(normalizeDragonName(a)==='redfurry'&&normalizeDragonName(b)==='redfury');
export function lookupDragon(player,query){
 ensureCollection(player);
 const input=String(query||'').trim();
 const number=/^#?\d+$/.test(input)?Number(input):null;
 const collectionNumber=/^(?:owned|collection)\s+#?(\d+)$/i.exec(input)?.[1];
 const owned=collectionNumber?(Number(collectionNumber)>=1&&Number(collectionNumber)<=player.dragons.length?{d:player.dragons[Number(collectionNumber)-1],i:Number(collectionNumber)-1}:null):number!==null?(number>=1&&number<=player.dragons.length?{d:player.dragons[number-1],i:number-1}:null):player.dragons.map((d,i)=>({d,i})).find(({d})=>sameSpecies(d.species,input));
 const species=owned?dragonSpeciesInfo(owned.d.species):(number!==null?dragonSpeciesById(number):collectionNumber?null:dragonSpeciesInfo(input));
 if(!owned&&!species)return {error:'Dragon not found in your collection or the bestiary.'};
 const d=owned?.d;
 const catalog=species||dragonSpeciesInfo(d?.species);
 const speciesName=catalog?.species||d?.species;
 const ownedDragons=player.dragons.map((dragon,index)=>({dragon,index})).filter(({dragon})=>sameSpecies(dragon.species,speciesName));
 const ownedIds=new Set(ownedDragons.map(({dragon})=>dragon.id));
 const placedIds=new Set();
 const partyPositions=[];
 for(let index=0;index<(player.party||[]).length;index++){
  const id=player.party[index];
  if(ownedIds.has(id)&&!placedIds.has(id)){partyPositions.push(index+1);placedIds.add(id);}
 }
 const denPositions=[];
 for(let index=0;index<(player.den||[]).length;index++){
  const id=player.den[index];
  if(ownedIds.has(id)&&!placedIds.has(id)){denPositions.push(index+1);placedIds.add(id);}
 }
 const partyDisplay=partyPositions.length?partyPositions.map(position=>'Party • Slot '+position+'/6').join(', '):'Non';
 const denDisplay=denPositions.length?denPositions.map(position=>'Den • Position '+position).join(', '):'Non';
 const result=['✧ ═══ ◈ 𝐃𝐑𝐀𝐆𝐎𝐍 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ◈ ═══ ✧','','🌌 BESTIARY  /  ASTRAL DATABASE',''];
 if(catalog)result.push('📖 Bestiary #'+catalog.bestiaryId+' / '+ALL_DRAGON_SPECIES.length);
 if(d)result.push(describeDragon(d));
 else result.push('🐉 *'+clean(catalog.species)+'*','Class: '+clean(catalog.dragonClass),'Rarity: '+clean(catalog.rarity),'Power tier: '+catalog.powerTier+'/5');
 result.push('📦 Owned: '+(ownedDragons.length?String(ownedDragons.length):'Non'));
 if(!ownedDragons.length)result.push('🔒 Not owned');
 result.push('🏮 '+partyDisplay);
 result.push('🛖 '+denDisplay);
 if(d)result.push('🔢 Collection ID: '+(owned.i+1));
 if(catalog?.evolutionStage)result.push('✨ Evolution: '+catalog.evolutionStage+'/3 | Base: '+clean(catalog.baseSpecies));
 else result.push('✨ Evolution: Base form');
 const lore=speciesLore(catalog?.baseSpecies||catalog?.species);
 if(lore)result.push('🌍 Habitat: '+lore.habitat,'⚔️ Attack style: '+lore.combat,'🔎 Trait: '+lore.trait);
 result.push('','','━━━━━━━━━━ ✦ ━━━━━━━━━━','','⌬ DOSSIER SCAN  /  COMPLETE');
 return {text:result.join('\n')};
}
export default {
 name:'dragon',aliases:['pc'],description:'Look up a dragon by permanent bestiary number, name or owned position',
 async execute({sender,reply,prefix,args,sock,message}){
  const player=(await readDatabase()).players?.[sender];
  if(!player)return reply('Register first with '+prefix+'register.');
  const query=args.join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'dragon 1 | '+prefix+'dragon Red Fury | '+prefix+'dragon owned 1');
  const result=lookupDragon(player,query);
  if(result.text&&sock&&message){
   const collectionNumber=/^(?:owned|collection)\\s+#?(\\d+)$/i.exec(query)?.[1];
   const directNumber=/^#?(\\d+)$/.exec(query)?.[1];
   const ownedSpecies=collectionNumber?player.dragons[Number(collectionNumber)-1]?.species:directNumber?player.dragons[Number(directNumber)-1]?.species:player.dragons.find(d=>sameSpecies(d.species,query))?.species;
   const species=ownedSpecies||dragonSpeciesInfo(query)?.species;
   if(species&&isMythicalSpecies(species)&&await sendMythicalArtwork(sock,message.key.remoteJid,species,result.text,message))return;
  }
  return reply(result.text||result.error);
 }
};
