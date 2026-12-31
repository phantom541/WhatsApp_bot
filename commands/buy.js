import {updateDatabase} from '../lib/database.js';
import {ALL_GOODS,CHARMS} from '../lib/catalog.js';
import {giveItem,canGiveItem} from '../lib/items.js';
import {creditCreatorRevenue,charmPurchaseSummary} from '../lib/economy.js';
import {world} from '../lib/world-events.js';

export default {name:'buy',requiresStarter:true,description:'Purchase Mart items or charms',async execute({sender,reply,args,prefix}){
 const key=(args[0]||'').toLowerCase().replace(/[-_ ]/g,''),qty=args[1]===undefined?1:Number(args[1]),item=ALL_GOODS[key];
 if(!item||!Number.isSafeInteger(qty)||qty<1||qty>20)return reply('Usage: '+prefix+'buy potion 2. Browse '+prefix+'mart or '+prefix+'shop.');
 const isCharm=Boolean(CHARMS[key]);
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first with '+prefix+'register.'};
  const activeBattle=Object.values(world(db).battles||{}).some(b=>b&&(b.player===sender||b.opponent===sender||b.participants?.[sender]));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot buy during a battle. Finish, lose, or leave the battle first.'};
  const cost=item.price*qty;
  const balance=p.coins===undefined?0:Number(p.coins);
  if(!Number.isSafeInteger(cost)||cost<=0||!Number.isSafeInteger(balance)||balance<0)return {error:'Your currency data is invalid. Please contact staff.'};
  if(!isCharm&&!canGiveItem(p,key,qty))return {error:'Your inventory cannot accept this item quantity.'};
  if(balance<cost)return {error:'Not enough Berries. Need '+cost.toLocaleString('en-US')+', have '+(p.coins||0).toLocaleString('en-US')+'.'};
  if(isCharm){
   // Charms are permanent rider upgrades. They apply automatically to party position 1.
   if(!p.charms||typeof p.charms!=='object'||Array.isArray(p.charms))p.charms={};
   p.charms[key]=(Number(p.charms[key])||0)+qty;
  }else if(!giveItem(p,key,qty))return {error:'The item could not be added to your inventory. No payment was taken.'};
  p.coins=balance-cost;
  const creator=creditCreatorRevenue(db,cost,'purchase:'+key);
  return {balance:p.coins,creator,charm:isCharm?charmPurchaseSummary(p,key,prefix):''};
 });
 if(r.error)return reply(r.error);
 const receipt='🛍️ *PURCHASE COMPLETE*\n'+qty+' × '+item.name+'\nPaid: '+(item.price*qty).toLocaleString('en-US')+' Berries\nYour pouch: '+r.balance.toLocaleString('en-US')+' Berries\n'+(r.creator.pending?'Creator credit reserved until the creator account is registered.':'Payment credited to the creator account.');
 return reply(receipt+(r.charm?'\n\n'+r.charm:''));
}};
