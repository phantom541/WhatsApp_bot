import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'setberries',aliases:['setcoins'],description:'Creator set a rider Berries balance',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=resolved.target,value=Number(resolved.fromContext?resolved.args[0]:resolved.args[1]);
 if(!target||!Number.isSafeInteger(value)||value<0||value>100000000)return reply('Usage: '+prefix+'setberries NUMBER 100000 or reply/tag with '+prefix+'setberries 100000');
 const r=await updateDatabase(db=>{
 if(!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator only.';
 const found=targetPlayer(db,target);if(!found)return 'Player not found.';
 found.player.coins=value;logStaff(db,phone,'setcoins',target);return '🍓 Berries balance set to '+value+'.';
 });return reply(r);
}};
