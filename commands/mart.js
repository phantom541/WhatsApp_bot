import {MART_PAGES} from '../lib/catalog.js';
const FILTERS=[
 {keys:['healing','potions','potion'],pages:[0]},
 {keys:['battle','boosters','tonics'],pages:[1]},
 {keys:['capture','nets','bait','supplies'],pages:[2]},
 {keys:['evolution','megastones','stones'],pages:[3,4]},
 {keys:['training','items'],pages:[5]},
 {keys:['rare','key','treasures'],pages:[6]}
];
export default {name:'mart',requiresStarter:true,description:'Browse seven pages of dragon supplies or filter by category',async execute({reply,args,prefix}){
 const flag=args.find(x=>/^--(?:category|cat)=/i.test(x));
 if(flag){
  const key=flag.split('=').slice(1).join('=').toLowerCase();
  const filter=FILTERS.find(x=>x.keys.includes(key));
  if(!filter)return reply('Unknown category. Try: healing, battle, capture, evolution, training, rare.');
  const pages=filter.pages.map(i=>MART_PAGES[i]);
  return reply('🏬 *Dragon Mart | '+key.toUpperCase()+'*\n\n'+pages.map(p=>'*'+p.title+'*\n'+p.items.map(x=>'• *'+x.name+'* ('+x.id+') - '+x.price+' Berries').join('\n')).join('\n\n')+'\n\nBuy with '+prefix+'buy <item> [quantity].');
 }
 const n=args.length?Number(args[0]):1;
 if(!Number.isInteger(n)||n<1||n>7)return reply('Choose a mart page from 1 to 7, or use --category=<name>.');
 const p=MART_PAGES[n-1];
 return reply('🏬 *Dragon Mart | Page '+n+'/7*\n*'+p.title+'*\n\n'+p.items.map((x,i)=>(i+1)+'. *'+x.name+'* ('+x.id+') - '+x.price+' Berries\n'+x.description).join('\n\n')+'\n\n'+prefix+'mart '+(n===7?1:n+1)+' | '+prefix+'buy '+p.items[0].id+' 1');
}};