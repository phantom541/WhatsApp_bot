import {updateDatabase} from '../lib/database.js';
import {CHARMS} from '../lib/catalog.js';
import {inventoryCount,consumeItem} from '../lib/items.js';
import {ensureCollection} from '../lib/collection.js';

// Charms now apply automatically when bought. This command only activates old bag charms.
export default {name:'equipcharm',requiresStarter:true,description:'Activate an old bag charm (charms bought now apply automatically)',async execute({sender,reply,args,prefix}){
 const key=(args.find(arg=>CHARMS[String(arg||'').toLowerCase()])||args[1]||args[0]||'').toLowerCase();
 if(!CHARMS[key])return reply('✨ *CHARMS*\nCharms bought from '+prefix+'shop apply automatically to party position 1.\nOld charms in your bag can be activated with '+prefix+'equipcharm <charm id>.\nCharms: '+Object.keys(CHARMS).join(', '));
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return 'Register first with '+prefix+'register.';
  ensureCollection(p);
  const active=Math.max(0,Math.floor(Number(p.charms?.[key])||0));
  if(inventoryCount(p,key)>0){
   consumeItem(p,key);
   p.charms[key]=active+1;
   return '✨ *CHARM ACTIVATED*\n'+CHARMS[key].name+' now boosts party position 1 by +'+Math.round(CHARMS[key].bonus*100)+'%.\nTotal '+CHARMS[key].name+' count: '+(active+1)+'\nNo need to equip charms bought now; they apply automatically.';
  }
  if(active>0)return '✨ '+CHARMS[key].name+' is already active on party position 1 (×'+active+').';
  return 'You do not own '+CHARMS[key].name+'. Buy it with '+prefix+'buy '+key+' and it will apply automatically.';
 });
 return reply(result);
}};
