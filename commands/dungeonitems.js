import {readDatabase} from '../lib/database.js';
import {inventoryCount} from '../lib/items.js';
import {MART_ITEMS} from '../lib/catalog.js';
import {DUNGEON_REWARD_IDS} from '../lib/item-guidance.js';
export default {name:'dungeonitems',aliases:['ditems','dungeonbag'],requiresStarter:true,description:'View dungeon rewards and how to use them',async execute({sender,reply,prefix}){
 const p=(await readDatabase()).players?.[sender];if(!p)return reply('Register first with '+prefix+'register.');
 const entries=DUNGEON_REWARD_IDS.map(id=>({item:MART_ITEMS[id],count:inventoryCount(p,id)})).filter(x=>x.item&&x.count>0);
 if(!entries.length)return reply('🏰 *DUNGEON REWARD INVENTORY*\\n\\nNo dungeon reward materials found. Defeat a Floor 15 boss to earn gate-specific rewards.\\n\\nUse '+prefix+'iteminfo <item> to inspect any material.');
 const lines=entries.map(({item,count},index)=>(index+1)+'. *'+item.name+'* ×'+count+'\\n   '+item.description+'\\n   ⌬ '+prefix+'iteminfo '+item.id);
 return reply(['🏰 *DUNGEON REWARD INVENTORY*','',...lines,'','━━━━━━━━━━━━━━━━','Use '+prefix+'iteminfo <item> to see its effect and exact use route.'].join('\\n'));
}};