import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {exploreRegion,explorationStatusLines,EXPLORE_COOLDOWN_MS,currentExploreRegion} from '../lib/exploration.js';
import {REGIONS} from '../lib/regions.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);

export default {name:'explore',aliases:['exploration','expedition'],requiresStarter:true,description:'Explore your region for Berries, items and secrets',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help')return reply([
  '🧭 *EXPLORATION*','',
  'Explore your current region with '+prefix+'explore.',
  'You gain region progress, Berries, items and secrets. Each new secret also raises the bond of your active dragon.',
  'Secrets unlock at 25, 50, 75 and 100 progress in each of the seven regions.',
  'Exploration has a '+Math.round(EXPLORE_COOLDOWN_MS/1000)+'-second cooldown.',
  '',
  '• '+prefix+'explore  · Explore your current region',
  '• '+prefix+'explore status  · View progress and secrets for all regions',
  '• '+prefix+'travel <region>  · Change your current region'
 ].join('\n'));
 if(action==='status'||action==='map'){
  const db=await readDatabase(),p=db.players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  const lines=['🧭 *EXPLORATION MAP*','',...explorationStatusLines(p),'','Current region: *'+(REGIONS[currentExploreRegion(p)]?.name||'Berk Cliffs')+'*','⌬ '+prefix+'explore  •  '+prefix+'travel <region>'];
  return reply(lines.join('\n'));
 }
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];
  if(!p)return {error:'Register first with '+prefix+'register.'};
  ensureCollection(p);
  return exploreRegion(db,sender);
 });
 if(r.error)return reply('🧭 *EXPLORE*\n'+r.error);
 const lines=[
  '✧ ═══ ◈ 𝐄𝐗𝐏𝐋𝐎𝐑𝐀𝐓𝐈𝐎𝐍 ◈ ═══ ✧','',
  '📍 *'+r.regionName+'*',
  r.text,
  '🧭 Progress: '+r.oldProgress+' → '+r.progress+'/'+100+' (+'+r.gain+')'
 ];
 if(r.coins)lines.push('🍓 Berries: +'+r.coins.toLocaleString('en-US'));
 if(r.items?.length)lines.push('🎁 Items: '+r.items.map(i=>i.name).join(', '));
 for(const secret of r.discovered){
  lines.push('','🔎 *SECRET FOUND: '+secret.icon+' '+clean(secret.name)+'*','   '+secret.text);
 }
 if(r.bond)lines.push('💞 Bond: +'+r.bond.gain+' with '+clean(r.bond.species)+' → '+r.bond.value+'/100 ('+r.bond.to+')');
 lines.push('','🔐 Secrets in this region: '+r.totalDiscoveries+'/'+r.totalSecrets,'⌬ '+prefix+'explore again soon  •  '+prefix+'explore status');
 return reply(lines.join('\n'));
}};
