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
 else if(item.id==='primalstone'){route='!useitem primalstone [party slot]. Permanently increases the target dragon maximum HP by 2% (minimum +10 HP).';effect='Permanent maximum HP upgrade.';consumable=true;}
 else if(['dragonpearl','shadowstone','rootcrystal','moonshard','auricore','tidalheart','riftblood','frostsigil','stormcore','bronzecrest','roseheart','furycrystal','volcanicore','oceanheart'].includes(item.id)){const upgrades={dragonpearl:'critical stat by 2',shadowstone:'defense by 3',rootcrystal:'defense by 3',moonshard:'speed by 3',auricore:'attack by 3',tidalheart:'defense by 3',riftblood:'attack by 3',frostsigil:'defense by 3',stormcore:'speed by 3',bronzecrest:'defense by 2',roseheart:'critical stat by 2',furycrystal:'attack by 2',volcanicore:'attack by 2',oceanheart:'defense by 2'};route='!useitem '+item.id+' [party slot]. Permanently increases the target dragon’s '+upgrades[item.id]+'.';effect='Permanent dragon training material. The item is consumed only when the upgrade succeeds.';consumable=true;}
 else if(usable){route='Use '+(item.id==='xpbook'||item.id==='xpmanual'||item.id==='skillscroll'||item.id==='trainingweight'||item.id==='agilityring'||item.id==='defenseplate'||item.id==='bondtreat'?'!useitem '+item.id+' [party slot]':'!useitem '+item.id+' [party slot]')+'. The item is only consumed when the use succeeds.';effect='Direct-use supply. Its effect depends on the item and the selected dragon.';}
 else if(/stone$/.test(item.id)){route='!evolve <party slot> '+item.id;effect='Evolution material. It is consumed only when the matching evolution succeeds.';}
 return {id:item.id,name:item.name,description:item.description||'No additional description is available.',category,route,effect,consumable,usable,charm};
}
