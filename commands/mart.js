import {MART_PAGES} from '../lib/catalog.js';
const FILTERS=[
 {keys:['healing','potions','potion'],pages:[0]},
 {keys:['battle','boosters','tonics'],pages:[1]},
 {keys:['capture','nets','bait','supplies'],pages:[2]},
 {keys:['evolution','megastones','stones'],pages:[3,4]},
 {keys:['training','items'],pages:[5]},
 {keys:['rare','key','treasures'],pages:[6]}
];
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,60);
const art='╭━━━━━━━━━━━━━━━━━━━━━━╮\n│   🐉 *DRAGON MART*   │\n╰━━━━━━━━━━━━━━━━━━━━━━╯';
export default {name:'mart',requiresStarter:true,description:'Browse seven premium pages of dragon supplies or filter by category',async execute({reply,args,prefix}){
 const flag=args.find(x=>/^--(?:category|cat)=/i.test(x));
 if(flag){
  const key=flag.split('=').slice(1).join('=').toLowerCase(),filter=FILTERS.find(x=>x.keys.includes(key));
  if(!filter)return reply('🛒 Category not found. Try healing, battle, capture, evolution, training or rare.');
  const pages=filter.pages.map(i=>MART_PAGES[i]);
  return reply(art+'\n\n🧭 *'+key.toUpperCase()+' SECTION*\n'+pages.map(p=>'┏━━ '+p.title+' ━━┓\n'+p.items.map(x=>'◆ *'+x.name+'*\n  ├ ID: `'+x.id+'`\n  ├ Price: 🍓 *'+x.price.toLocaleString()+' Berries*\n  └ '+clean(x.description)).join('\n')).join('\n\n')+'\n\n╰─ Purchase: '+prefix+'buy <item> [quantity]');
 }
 const n=args.length?Number(args[0]):1;if(!Number.isInteger(n)||n<1||n>7)return reply('Choose a page from 1 to 7, or '+prefix+'mart --category=healing');
 const p=MART_PAGES[n-1];
 return reply(art+'\n\n📦 *PAGE '+n+'/7*  •  '+p.title.toUpperCase()+'\n━━━━━━━━━━━━━━━━━━━━\n'+p.items.map((x,i)=>'┌─ *'+String(i+1).padStart(2,'0')+' | '+x.name+'*\n│ 🏷️ ID: `'+x.id+'`\n│ 💰 Price: *'+x.price.toLocaleString()+' Berries*\n└─ '+clean(x.description)).join('\n\n')+'\n━━━━━━━━━━━━━━━━━━━━\n📜 *Order Guide*\n'+prefix+'buy <item> [quantity]\nExample: '+prefix+'buy potion 1\n\n🧭 Browse next: '+prefix+'mart '+(n===7?1:n+1));
}};
