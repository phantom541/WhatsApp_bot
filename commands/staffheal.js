import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'staffheal',description:'Heal a player collection',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=resolved.target;if(!target)return reply('Usage: '+prefix+'staffheal NUMBER or tag/reply to a player.');
 const result=await updateDatabase(db=>{
 if(roleRank(roleOf(db,phone))<1)return 'Bot staff only.';
 const found=targetPlayer(db,target);if(!found)return 'Player not found.';
 if(found.player.activeEncounter)return 'Player is in battle.';
 for(const dragon of found.player.dragons||[])dragon.hp=dragon.maxHp||dragon.hp;
 logStaff(db,phone,'staffheal',target);return 'Player dragons recovered.';
 });return reply(result);
}};
