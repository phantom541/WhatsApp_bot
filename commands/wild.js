import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
export default {name:'wild',description:'Toggle high-level wild dragon spawns (Mods or higher)',async execute({phone,args,reply}){
 const mode=String(args?.[0]||'').toLowerCase();
 if(!['on','off','status'].includes(mode))return reply('Usage: _wild on | off | status');
 const result=await updateDatabase(db=>{
  if(roleRank(roleOf(db,phone))<1)return {error:'Mods or higher can control Wild Mode.'};
  if(mode==='status')return {status:!!db.wildMode};
  db.wildMode=mode==='on';
  return {status:db.wildMode};
 });
 if(result.error)return reply(result.error);
 return reply(result.status?'🌪️ *Wild Mode ON*\nNew random dragon spawns will appear at levels 51–97.':'🌿 *Wild Mode OFF*\nNew random dragon spawns will appear at levels 17–28.');
}};
