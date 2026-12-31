import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {inventoryCount} from '../lib/items.js';
import {CORRUPTION_THRESHOLD,CORRUPTION_MAX,PURIFY_ITEM,STABILIZE_ITEM,CORRUPTION_MATERIAL_NAMES,ensureCorruption,corruptionLine,purifyDragon,stabilizeDragon,embraceDragon,corruptionExposureForRegion} from '../lib/corruption.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);

export default {name:'corruption',aliases:['corrupt','corrupted'],requiresStarter:true,description:'Purify, stabilize or embrace dragon corruption',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help')return reply([
  '🟣 *DRAGON CORRUPTION*','',
  'Exploring Volcanic Ridge, Ancient Ruins and Tidal Depths, or facing bosses, exposes dragons to corruption.',
  'At '+CORRUPTION_THRESHOLD+'/'+CORRUPTION_MAX+' exposure a dragon becomes Corrupted. It gains a mutation, an ability and a changed battle behavior.',
  '',
  '• '+prefix+'corrupt  · View corruption status for your party',
  '• '+prefix+'corrupt purify <slot>  · Spend 1 '+CORRUPTION_MATERIAL_NAMES[PURIFY_ITEM]+' to cleanse corruption (+5% defense)',
  '• '+prefix+'corrupt stabilize <slot>  · Spend 1 '+CORRUPTION_MATERIAL_NAMES[STABILIZE_ITEM]+' to keep the power safely (+8% ATK/DEF/SPD)',
  '• '+prefix+'corrupt embrace <slot>  · Accept the corruption for maximum power (risky backlash)',
  '',
  'Purifying Dew can be found while exploring corrupted regions. Void Crystals drop from corrupted dragons in battle.'
 ].join('\n'));
 if(['purify','stabilize','embrace'].includes(action)){
  const slot=Number(args[1]);
  if(!Number.isInteger(slot)||slot<1||slot>6)return reply('Usage: '+prefix+'corrupt '+action+' <party slot 1-6>');
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   const dragon=partyDragon(p,slot);
   if(!dragon)return {error:'That party slot is empty.'};
   const handler=action==='purify'?purifyDragon:action==='stabilize'?stabilizeDragon:embraceDragon;
   const result=handler(p,dragon);
   return result.error?result:{...result,species:dragon.species};
  });
  if(r.error)return reply('🟣 *CORRUPTION*\n'+r.error);
  const titles={purified:'PURIFIED',stabilized:'STABILIZED',embraced:'EMBRACED'};
  const summary={purified:'The corruption is cleansed. The dragon gains permanent +5% defense.',stabilized:'The power is bound safely. The mutation stays and the dragon gains +8% ATK, DEF and SPD.',embraced:'The dragon accepts the corruption. It gains maximum power, but attacks can trigger backlash.'}[action];
  return reply(['✧ ═══ ◈ 𝐂𝐎𝐑𝐑𝐔𝐏𝐓𝐈𝐎𝐍 ◈ ═══ ✧','',r.line,clean(r.species)+' is now '+titles[action]+'.',summary].join('\n'));
 }
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 const lines=['✧ ═══ ◈ 𝐂𝐎𝐑𝐑𝐔𝐏𝐓𝐈𝐎𝐍 ◈ ═══ ✧','','🧪 Materials: '+CORRUPTION_MATERIAL_NAMES[PURIFY_ITEM]+' ×'+inventoryCount(p,PURIFY_ITEM)+'  •  '+CORRUPTION_MATERIAL_NAMES[STABILIZE_ITEM]+' ×'+inventoryCount(p,STABILIZE_ITEM),'','🐉 *Party corruption*'];
 let any=false;
 for(let slot=1;slot<=6;slot++){
  const dragon=partyDragon(p,slot);
  if(!dragon)continue;
  any=true;
  ensureCorruption(dragon);
  lines.push('┃ '+slot+'. '+clean(dragon.species)+' — '+corruptionLine(dragon).replace('🟣 Corruption: ',''));
 }
 if(!any)lines.push('Your party is empty.');
 lines.push('','Exposure by region: '+Object.entries({volcano:corruptionExposureForRegion('volcano'),ruins:corruptionExposureForRegion('ruins'),ocean:corruptionExposureForRegion('ocean')}).map(([key,value])=>key+' +'+value).join('  •  '));
 lines.push('⌬ '+prefix+'corrupt purify|stabilize|embrace <slot>  •  '+prefix+'corrupt help');
 return reply(lines.join('\n'));
}};
