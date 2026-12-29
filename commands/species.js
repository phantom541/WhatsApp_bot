import {speciesLore} from '../lib/species-lore.js';
import {ALL_DRAGON_SPECIES,DRAGON_CLASSES,searchDragonCatalog} from '../lib/dragons.js';
import {COLOSSAL_ARCHIVE_SPECIES} from '../lib/franchise-species.js';
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,50);
export default {
 name:'species',description:'Browse 500+ dragons by class, rarity, or name',
 async execute({args,reply,prefix}){
  const first=(args[0]||'').toLowerCase();
  if(!first)return reply('🐉 *DRAGON BESTIARY*\n'+(ALL_DRAGON_SPECIES.length+COLOSSAL_ARCHIVE_SPECIES.length)+' catalog entries.\nUse '+prefix+'species strike, '+prefix+'species rare 2, '+prefix+'species colossal, or '+prefix+'species Night Fury.');
  let entries,heading,page=1;
  if(DRAGON_CLASSES[first]){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.dragonClass===first);heading=DRAGON_CLASSES[first].label+' Class';
   page=Number(args[1]||1);
  }else if(['colossal','archive'].includes(first)){
   entries=COLOSSAL_ARCHIVE_SPECIES;heading='Colossal Archive';
   page=Number(args[1]||1);
  }else if(['common','uncommon','rare','epic','legendary'].includes(first)){
   entries=ALL_DRAGON_SPECIES.filter(d=>d.rarity.toLowerCase()===first);heading=first+' Dragons';
   page=Number(args[1]||1);
  }else{
   const query=args.join(' ');
   const matches=searchDragonCatalog(query,12);
   if(!matches.length)return reply('No catalog match found for: '+clean(query)+'. Try a shorter name or use '+prefix+'species to browse.');
   const found=matches[0];
   if(matches.length>1)return reply('🔎 *BESTIARY SEARCH*\nMatches for: '+clean(query)+'\n'+matches.map(d=>'• '+clean(d.species)+(d.archiveOnly?' · Archive only':'')).join('\n')+'\n\nUse the full dragon name to view its entry.');
   if(found.archiveOnly)return reply('🐉 *'+clean(found.species)+'*\nClass: '+clean(found.dragonClass)+'\nRarity: '+found.rarity+'\nPower tier: '+found.powerTier+'/5\nOrigin: '+clean(found.origin)+'\nStatus: Archive entry only\n'+clean(found.description));
   const lore=speciesLore(found.baseSpecies||found.species);
   return reply('🐉 *'+clean(found.species)+'*\nClass: '+clean(found.dragonClass)+'\nRarity: '+found.rarity+'\nPower tier: '+found.powerTier+'/5\nOrigin: '+(found.origin==='original'?'Original Dragon Bot':'HTTYD catalog')+'\n'+clean(found.description||'Dragon species from the franchise.')+(lore?'\nHabitat: '+lore.habitat+'\nAttack style: '+lore.combat+'\nNotable trait: '+lore.trait:''));
  }
  const pages=Math.ceil(entries.length/12);
  if(!Number.isSafeInteger(page)||page<1||page>pages)return reply('Choose a page between 1 and '+pages+'.');
  const lines=entries.slice((page-1)*12,page*12).map(d=>'• '+clean(d.species)+' · '+d.rarity+' · Tier '+d.powerTier);
  return reply('📖 *'+heading.toUpperCase()+'*\nPage '+page+'/'+pages+' | '+entries.length+' species\n'+lines.join('\n')+'\nNext: '+prefix+'species '+first+' '+(page+1));
 }
};
