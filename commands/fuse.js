import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {inventoryCount} from '../lib/items.js';
import {FUSION_MIN_LEVEL,FUSION_MIN_BOND,FUSION_COST,FUSION_MATERIAL,FUSION_MATERIAL_NAME,FUSION_COOLDOWN_MS,fusionRecipeLines,fusionEligibility,fuseDragons,elementOf} from '../lib/fusion.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);
const leftText=ms=>{const total=Math.max(1,Math.ceil(ms/1000));if(total<60)return total+'s';const m=Math.floor(total/60),s=total%60;return m+'m'+(s?' '+s+'s':'');};

export default {name:'fuse',aliases:['fusion'],requiresStarter:true,description:'Fuse two compatible party dragons into a unique species',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help'||action==='recipes')return reply([
  '🧬 *DRAGON FUSION*','',
  'Fuse two healthy party dragons that are level '+FUSION_MIN_LEVEL+'+ with Trusted bond ('+FUSION_MIN_BOND+').',
  'Fusion costs '+FUSION_COST.toLocaleString('en-US')+' Berries and 1 '+FUSION_MATERIAL_NAME+'. It has a '+Math.round(FUSION_COOLDOWN_MS/60000)+'-minute cooldown.',
  'Both original dragons are always preserved. The fused dragon is a unique Mythic species with a new ability.',
  'Fusion Cores drop from Colossi and dungeon bosses.',
  '','*Recipes*',...fusionRecipeLines(),'','⌬ '+prefix+'fuse <slotA> <slotB>'
 ].join('\n'));
 if(args.length>=2&&/^\d+$/.test(args[0])&&/^\d+$/.test(args[1])){
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   return fuseDragons(p,args[0],args[1]);
  });
  if(r.error)return reply('🧬 *FUSION*\n'+r.error);
  return reply([
   '✧ ═══ ◈ 𝐅𝐔𝐒𝐈𝐎𝐍 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄 ◈ ═══ ✧','',
   '✨ *'+clean(r.species)+'* has been born!',
   'Class: '+clean(r.dragonClass)+'  •  Level '+r.level+'  •  Rarity: Mythic',
   'Ability: *'+clean(r.ability)+'*',
   '🧬 Elements: '+r.recipe.elements.map(e=>e.toUpperCase()).join(' + '),
   '👪 Parents: '+r.parents.map(x=>clean(x.species)).join(' + ')+' (both preserved)',
   '🏠 Sent to: '+r.destination,
   '💰 Cost: '+r.cost.toLocaleString('en-US')+' Berries  •  Pouch: '+r.coins.toLocaleString('en-US')
  ].join('\n'));
 }
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 const now=Date.now();
 const lines=['✧ ═══ ◈ 𝐃𝐑𝐀𝐆𝐎𝐍 𝐅𝐔𝐒𝐈𝐎𝐍 ◈ ═══ ✧','','🧪 '+FUSION_MATERIAL_NAME+': ×'+inventoryCount(p,FUSION_MATERIAL)+'  •  🪙 '+Number(p.coins||0).toLocaleString('en-US')+' Berries'];
 const cooldown=p.lastFusionAt&&now-p.lastFusionAt<FUSION_COOLDOWN_MS?'  •  Rest: '+leftText(FUSION_COOLDOWN_MS-(now-p.lastFusionAt)):'';
 lines.push(cooldown.trim(),'','🐉 *Eligible party dragons*');
 let any=false;
 for(let slot=1;slot<=6;slot++){
  const dragon=partyDragon(p,slot);
  if(!dragon)continue;
  any=true;
  const problem=fusionEligibility(dragon);
  lines.push('┃ '+slot+'. '+clean(dragon.species)+' — '+String(elementOf(dragon)).toUpperCase()+'  •  Lv '+dragon.level+'  •  '+(problem?'⚠️ '+problem:'✅ ready'));
 }
 if(!any)lines.push('Your party is empty.');
 lines.push('','*Recipes*',...fusionRecipeLines());
 lines.push('','⌬ '+prefix+'fuse <slotA> <slotB>  •  '+prefix+'fuse recipes');
 return reply(lines.join('\n'));
}};
