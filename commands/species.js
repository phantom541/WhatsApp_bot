import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {speciesLore} from '../lib/species-lore.js';
import {ALL_DRAGON_SPECIES,DRAGON_CLASSES,ALPHA_DRAGON_CLASS,searchDragonCatalog} from '../lib/dragons.js';
import {COLOSSAL_ARCHIVE_SPECIES} from '../lib/franchise-species.js';
import {sendMythicalArtwork} from '../lib/mythical-artwork.js';
import {guildDragonInfo} from '../lib/guild-dragons.js';

const GUILD_DRAGON_ARTWORK=Object.freeze({
 voidark:'IMG-20270101-WA0532(1).jpg',
 voltharion:'IMG-20270101-WA0571(1).jpg',
 aetherionomega:'IMG-20270101-WA0570(1).jpg'
});
const speciesKey=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
async function sendGuildDragonArtwork(sock,message,species,caption){
 const filename=GUILD_DRAGON_ARTWORK[speciesKey(species)];
 if(!filename||!sock||!message?.key?.remoteJid)return false;
 let image;
 try{
  image=await readFile(join(process.cwd(),'assets','guild_dragons',filename));
 }catch(error){
  if(error?.code==='ENOENT')return false;
  throw error;
 }
 await sock.sendMessage(message.key.remoteJid,{image,caption},{quoted:message});
 return true;
}

const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,50);
export default {
 name:'species',description:'Browse the complete numbered dragon catalog, by class, rarity, or name',
 async execute({args,reply,prefix,sock,message}){
  const first=(args[0]||'').toLowerCase();
  const fullCatalog=[...new Map([...COLOSSAL_ARCHIVE_SPECIES,...ALL_DRAGON_SPECIES].map(d=>[d.species.toLowerCase(),d])).values()];
  const listPageSize=25;
  let entries,heading,page=1;
  if(!first||first==='all'||/^\d+$/.test(first)){
   entries=fullCatalog;heading='Complete Dragon Bestiary';
   page=Number(first&&first!=='all'?first:args[first==='all'?1:0]||1);
  }else if(first==='alpha'){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes('alpha'));heading=ALPHA_DRAGON_CLASS.label+' Class';
   page=Number(args[1]||1);
  }else if(DRAGON_CLASSES[first]){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes(first)||d.dragonClass===first);heading=DRAGON_CLASSES[first].label+' Class';
   page=Number(args[1]||1);
  }else if(['colossal','archive'].includes(first)){
   entries=COLOSSAL_ARCHIVE_SPECIES;heading='Colossal Archive';
   page=Number(args[1]||1);
  }else if(['mythical','mythic'].includes(first)){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.mythical&&!d.evolutionStage);heading='Mythical Dragons';
   page=Number(args[1]||1);
  }else if(['common','uncommon','rare','epic','legendary'].includes(first)){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.rarity.toLowerCase()===first);heading=first+' Dragons';
   page=Number(args[1]||1);
  }else{
   const query=args.join(' ');
   const guildDragon=guildDragonInfo(query);
   if(guildDragon){
    const caption='🐉 *'+clean(guildDragon.species)+'*\\n'+clean(guildDragon.title)+'\\nTier: '+guildDragon.tier+'\\nRank: '+guildDragon.rank+'\\nClass: '+clean(guildDragon.classKey)+'\\nRarity: Guild Exclusive\\nPower tier: 6/5\\nA Guild-exclusive dragon with four fixed techniques.';
    if(await sendGuildDragonArtwork(sock,message,guildDragon.species,caption))return;
    return reply(caption);
   }
   const matches=searchDragonCatalog(query,12);
   if(!matches.length)return reply('No catalog match found for: '+clean(query)+'. Try a shorter name or use '+prefix+'species to browse.');
   const found=matches[0];
   if(matches.length>1)return reply('🔎 *BESTIARY SEARCH*\nMatches for: '+clean(query)+'\n'+matches.map(d=>'• '+clean(d.species)+(d.archiveOnly?' · Archive only':'')).join('\n')+'\n\nUse the full dragon name to view its entry.');
   if(found.archiveOnly)return reply('🐉 *'+clean(found.species)+'*\nClass: '+clean(found.dragonClass)+'\nRarity: '+found.rarity+'\nPower tier: '+found.powerTier+'/5\nOrigin: '+clean(found.origin)+'\nStatus: Archive entry only\n'+clean(found.description));
   const lore=speciesLore(found.baseSpecies||found.species);
   const classNames=(found.classes||[found.dragonClass]).map(key=>key==='alpha'?ALPHA_DRAGON_CLASS.label:(DRAGON_CLASSES[key]?.label||key)).join(', ');
   const caption='🐉 *'+clean(found.species)+'*\nClass: '+clean(found.dragonClass)+'\nClasses: '+clean(classNames)+'\nRarity: '+found.rarity+'\nPower tier: '+found.powerTier+'/5\nOrigin: '+(found.origin==='original'?'Original Dragon Bot':'HTTYD catalog')+'\n'+clean(found.description||'Dragon species from the franchise.')+(lore?'\nHabitat: '+lore.habitat+'\nAttack style: '+lore.combat+'\nNotable trait: '+lore.trait:'');
   if(await sendGuildDragonArtwork(sock,message,found.species,caption))return;
   if(found.mythical&&sock&&message&&await sendMythicalArtwork(sock,message.key.remoteJid,found.species,caption,message))return;
   return reply(caption);
  }
  const pageSize=heading==='Complete Dragon Bestiary'?listPageSize:12;
  const pages=Math.ceil(entries.length/pageSize);
  if(!Number.isSafeInteger(page)||page<1||page>pages)return reply('Choose a page between 1 and '+pages+'.');
  const offset=(page-1)*pageSize;
  const lines=entries.slice(offset,offset+pageSize).map((d,i)=>'№ '+(offset+i+1)+'. '+clean(d.species)+' · '+d.rarity+' · Tier '+d.powerTier);
  const nextCommand=heading==='Complete Dragon Bestiary'?prefix+'species '+(page+1):prefix+'species '+first+' '+(page+1);
  return reply('📖 *'+heading.toUpperCase()+'*\nPage '+page+'/'+pages+' | '+entries.length+' species\n'+lines.join('\n')+'\nNext: '+nextCommand+'\nSearch a species: '+prefix+'species Night Fury');
 }
};
