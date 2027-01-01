import {readDatabase} from '../lib/database.js';
import {inventoryCount} from '../lib/items.js';
import {resolveItem,itemGuidance} from '../lib/item-guidance.js';
export default {name:'iteminfo',aliases:['item','itemhelp'],requiresStarter:true,description:'Explain item effects and how to use them',async execute({sender,reply,args,prefix}){
 const query=args.join(' ').trim();if(!query)return reply('Usage: '+prefix+'iteminfo <item name or ID>.');
 const item=resolveItem(query);if(!item)return reply('Item not found. Browse '+prefix+'mart or '+prefix+'bag.');
 const info=itemGuidance(item),p=(await readDatabase()).players?.[sender],owned=p?inventoryCount(p,item.id):0;
 return reply(['✧ ═══ ◈ 𝐈𝐓𝐄𝐌 𝐃𝐀𝐓𝐀 ◈ ═══ ✧','', '🎁 *'+info.name+'*','🆔 ID: '+info.id,'📂 Category: '+info.category,'📦 You own: ×'+owned,'📝 '+info.description,'','⚙️ *Effect*',info.effect,'','🧭 *How to use*',info.route,'','♻️ Consumed on use: '+(info.consumable?'Yes, only after a successful action.':'No, retained or permanent.'),'','Use '+prefix+'dungeonitems to list every dungeon reward you own.'].join('\\n'));
}};