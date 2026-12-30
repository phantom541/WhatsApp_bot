import {updateDatabase} from '../lib/database.js';
import {ALL_GOODS} from '../lib/catalog.js';
import {giveItem} from '../lib/items.js';
import {creditCreatorRevenue,charmPurchaseSummary} from '../lib/economy.js';
import {CHARMS} from '../lib/catalog.js';
export default {name:'buy',requiresStarter:true,description:'Purchase mart items or charms',async execute({sender,reply,args,prefix}){
 const key=(args[0]||'').toLowerCase().replace(/[-_ ]/g,''),qty=args[1]===undefined?1:Number(args[1]),item=ALL_GOODS[key];
 if(!item||!Number.isSafeInteger(qty)||qty<1||qty>20)return reply('Usage: '+prefix+'buy potion 2. Browse '+prefix+'mart or '+prefix+'shop.');
 const r=await updateDatabase(db=>{
 const p=db.players?.[sender];if(!p)return {error:'Register first with '+prefix+'register.'};
 const cost=item.price*qty;
 if((p.coins||0)<cost)return {error:'Not enough Berries. Need '+cost.toLocaleString('en-US')+', have '+(p.coins||0).toLocaleString('en-US')+'.'};
 p.coins-=cost;giveItem(p,key,qty);
 const creator=creditCreatorRevenue(db,cost,'purchase:'+key);
 return {balance:p.coins,creator,charm:CHARMS[key]?charmPurchaseSummary(p,key,prefix):''};
 });
 if(r.error)return reply(r.error);
 const receipt='🛍️ *PURCHASE COMPLETE*\n'+qty+' × '+item.name+'\nPaid: '+(item.price*qty).toLocaleString('en-US')+' Berries\nYour pouch: '+r.balance.toLocaleString('en-US')+' Berries\n'+(r.creator.pending?'Creator credit reserved until the creator account is registered.':'Payment credited to the creator account.');
 return reply(receipt+(r.charm?'\n\n'+r.charm:''));
}};
