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
 const isDungeonReward=DUNGEON_REWARD_IDS.includes(item.id);
 const baseCategory=MART_PAGES.find(page=>page.items.some(entry=>entry.id===item.id))?.title||(charm?'Charms':'Special Item');
 const category=isDungeonReward?baseCategory+' / Dungeon Reward':baseCategory;
 let route='This material is consumed by the relevant upgrade or progression feature when an action succeeds.';
 let effect='Check the listed description and requirements before using it.';
 let consumable=true;
 if(charm){route='No command needed. Charms are permanent purchases and automatically boost the dragon in Party Position 1.';effect='Passive rider upgrade. It remains in your charm inventory and applies to the lead creature.';consumable=false;}
 else if(item.id==='primalstone'){route='Use !useitem primalstone [party slot] for a permanent maximum-HP increase of 2% (minimum +10 HP), OR !evolve [party slot] primalstone for an eligible ascension.';effect='Permanent maximum-HP upgrade or evolution material. The stone is consumed only after the selected action succeeds.';}
 else if(['dragonpearl','shadowstone'].includes(item.id)){
  const upgrade=item.id==='dragonpearl'?'critical stat by 2':'defense by 3';
  route='Use !useitem '+item.id+' [party slot] for a permanent '+upgrade+' increase, OR !evolve [party slot] '+item.id+' for an eligible ascension.';
  effect='Permanent dragon training material and compatible evolution stone. Consumed only after a successful action.';
 }
 else if(['rootcrystal','moonshard','auricore','tidalheart','riftblood','frostsigil','stormcore','bronzecrest','roseheart','furycrystal','volcanicore','oceanheart'].includes(item.id)){
  const upgrades={rootcrystal:'defense by 3',moonshard:'speed by 3',auricore:'attack by 3',tidalheart:'defense by 3',riftblood:'attack by 3',frostsigil:'defense by 3',stormcore:'speed by 3',bronzecrest:'defense by 2',roseheart:'critical stat by 2',furycrystal:'attack by 2',volcanicore:'attack by 2',oceanheart:'defense by 2'};
  route='Use !useitem '+item.id+' [party slot]. Permanently increases the target dragon’s '+upgrades[item.id]+'.';
  effect='Permanent dragon training material. The item is consumed only when the upgrade succeeds.';
 }
 else if(usable){route='Use !useitem '+item.id+' [party slot]. Omit the slot to target your active dragon. The item is consumed only after a successful use.';effect='Direct-use supply. Its effect depends on the item and the selected dragon.';}
 else if(/stone$/.test(item.id)){route='Use !evolve [party slot] '+item.id+'.';effect='Evolution material. It is consumed only when the matching evolution succeeds.';}
 return {id:item.id,name:item.name,description:item.description||'No additional description is available.',category,route,effect,consumable,usable,charm};
}
