import {MART_ITEMS,CHARMS,MART_PAGES} from './catalog.js';
import {USABLE_ITEMS} from './item-effects.js';
export const DUNGEON_REWARD_IDS=Object.freeze(['oceanheart','volcanicore','furycrystal','dragonpearl','shadowstone','primalstone','rootcrystal','moonshard','auricore','tidalheart','riftblood','frostsigil','stormcore','bronzecrest','roseheart']);
const slug=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function resolveItem(query){
 const key=slug(query);
 if(!key)return null;
 const all=[...Object.values(MART_ITEMS),...Object.values(CHARMS)];
 return all.find(item=>slug(item.id)===key)||all.find(item=>slug(item.name)===key)||all.find(item=>slug(item.id).includes(key)||slug(item.name).includes(key))||null;
}
export function itemGuidance(item){
 if(!item)return null;
 const charm=Boolean(CHARMS[item.id]),usable=USABLE_ITEMS.includes(item.id);
 const category=MART_PAGES.find(page=>page.items.some(entry=>entry.id===item.id))?.title||(charm?'Charms':DUNGEON_REWARD_IDS.includes(item.id)?'Dungeon Rewards':'Special Item');
 let route='This material is consumed by the relevant upgrade or progression feature when an action succeeds.';
 let effect='Check the listed description and requirements before using it.';
 let consumable=true;
 if(charm){route='No command needed. Charms are permanent purchases and automatically boost the dragon in Party Position 1.';effect='Passive rider upgrade. It remains in your charm inventory and applies to the lead creature.';consumable=false;}
 else if(usable){route='Use '+(item.id==='xpbook'||item.id==='xpmanual'||item.id==='skillscroll'||item.id==='trainingweight'||item.id==='agilityring'||item.id==='defenseplate'||item.id==='bondtreat'?'!useitem '+item.id+' [party slot]':'!useitem '+item.id+' [party slot]')+'. The item is only consumed when the use succeeds.';effect='Direct-use supply. Its effect depends on the item and the selected dragon.';}
 else if(/stone$/.test(item.id)){route='!evolve <party slot> '+item.id;effect='Evolution material. It is consumed only when the matching evolution succeeds.';}
 else if(['dragonpearl','primalstone','ancientscale','shadowstone','frostsigil','stormcore','bronzecrest','roseheart','tidalheart','riftblood','auricore','rootcrystal','oceanheart','volcanicore','furycrystal'].includes(item.id)){route='Check !iteminfo '+item.id+' and use the relevant evolution or crafting feature. It is not a generic battle consumable.';effect='Dungeon reward material. It is retained until a supported recipe consumes it.';consumable=false;}
 return {id:item.id,name:item.name,description:item.description||'No additional description is available.',category,route,effect,consumable,usable,charm};
}
