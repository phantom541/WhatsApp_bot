import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
export default {name:'wild',description:'Toggle high-level wild dragon spawns (Mods or higher)',async execute({phone,args,reply}){
 const mode=String(args?.[0]||'').toLowerCase();
 if(!['on','off','status'].includes(mode))return reply('Usage: ?wild on | off | status');
 const result=await updateDatabase(db=>{
  if(roleRank(roleOf(db,phone))<1)return {error:'Mods or higher can control Wild Mode.'};
  if(mode==='status')return {status:!!db.wildMode};
  db.wildMode=mode==='on';
  return {status:db.wildMode};
 });
 if(result.error)return reply(result.error);
 return reply(result.status?'✧ 𝐖𝐈𝐋𝐃 𝐒𝐈𝐆𝐍𝐀𝐋 𝐀𝐂𝐓𝐈𝐕𝐄 ✧\\n\\n🌌 High-level dragon signatures detected.\\n🐉 Spawn range  /  Lv.51–97\\n\\n⚡ HUNTER ALERT  /  ON':'✧ 𝐖𝐈𝐋𝐃 𝐒𝐈𝐆𝐍𝐀𝐋 𝐃𝐎𝐑𝐌𝐀𝐍𝐓 ✧\\n\\n🌿 Standard dragon signatures restored.\\n🐉 Spawn range  /  Lv.17–28\\n\\n⚡ HUNTER ALERT  /  OFF');
}};
