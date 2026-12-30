import {updateDatabase} from '../lib/database.js';
import {CHARMS} from '../lib/catalog.js';
import {inventoryCount} from '../lib/items.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
export default {name:'equipcharm',requiresStarter:true,description:'Equip a charm on the first party dragon',async execute({sender,reply,args,prefix}){
 const n=Number(args[0]),key=(args[1]||'').toLowerCase();
 if(n!==1||(!Object.hasOwn(CHARMS,key)&&key!=='none'))return reply('Charm effects are restricted to party position 1. Usage: '+prefix+'equipcharm 1 powercharm (or none)');
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return 'Register first with '+prefix+'register.';
  ensureCollection(p);const d=partyDragon(p,1);if(!d)return 'Your party position 1 is empty. Place a dragon there first.';
  if(key==='none'){const previous=d.equippedCharm;d.equippedCharm=null;return previous?'Charm unequipped from '+d.species+'.':'No charm is equipped on your party lead.';}
  if(d.equippedCharm===key)return d.species+' already has '+CHARMS[key].name+' equipped.';
  const previouslyEquipped=p.dragons.find(x=>x&&typeof x==='object'&&x.equippedCharm===key);
  if(!previouslyEquipped&&inventoryCount(p,key)<1)return 'You do not own '+CHARMS[key].name+'. Buy it first with '+prefix+'buy '+key+'.';
  if(previouslyEquipped)previouslyEquipped.equippedCharm=null;
  d.equippedCharm=key;
  const stat=CHARMS[key].stat,bonus=CHARMS[key].bonus,value=stat==='xp'?'+10% battle XP':stat.toUpperCase()+' +'+Math.round(bonus*100)+'%';
  return '✨ *CHARM EQUIPPED*\n🐉 '+d.species+' • Party position 1\n'+CHARMS[key].name+'\nEffect: '+value+'\nNo other party slot receives this bonus.';
 });
 return reply(result);
}};
