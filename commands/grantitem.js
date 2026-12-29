import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,safeAmount,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {ALL_GOODS} from '../lib/catalog.js';
import {giveItem} from '../lib/items.js';
export default {name:'grantitem',description:'Bot staff grant Mart and Shop items',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),item=(rest[0]||'').toLowerCase(),count=safeAmount(rest[1],20);
 if(!target||!ALL_GOODS[item]||!count)return reply('Usage: '+prefix+'grantitem NUMBER potion 2, tag a player, or reply to their message with '+prefix+'grantitem potion 2.');
 const r=await updateDatabase(db=>{
 if(roleRank(roleOf(db,phone))<1)return 'Bot staff only.';
 const found=targetPlayer(db,target);if(!found)return 'Target not found. Register first.';
 giveItem(found.player,item,count);logStaff(db,phone,'grantitem',item+' x'+count+' to '+target);
 return '🎁 Granted '+count+' '+ALL_GOODS[item].name+'.';
 });return reply(r);
}};
