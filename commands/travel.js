import {updateDatabase} from '../lib/database.js';
import {REGIONS} from '../lib/regions.js';
export default {name:'travel',requiresStarter:true,description:'Travel to any hunting region',async execute({sender,reply,args,prefix}){
 const key=(args[0]||'').toLowerCase();
 if(key!=='random'&&!REGIONS[key])return reply('Use '+prefix+'travel random or a region key shown in '+prefix+'regions.');
 const result=await updateDatabase(db=>{
  const p=db.players[sender];
  if(!p)return 'Register first with '+prefix+'register.';
  if(p.activeEncounter||p.pendingRecruit)return 'Finish the current encounter first.';
  p.region=key==='random'?null:key;
  return key==='random'?'🎲 Your hunts now choose a random region.':'🗺️ You travelled to '+REGIONS[key].name+'. Your future hunts will use this region. Change region anytime with '+prefix+'travel <region> or '+prefix+'travel random.';
 });
 return reply(result);
}};
