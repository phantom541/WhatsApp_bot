import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {ensureCollection} from '../lib/collection.js';
export default {name:'staffheal',description:'Heal a player collection',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=resolved.target;if(!target)return reply('Usage: '+prefix+'staffheal @player, or reply to a player with '+prefix+'staffheal.');
 const result=await updateDatabase(db=>{
 if(roleRank(roleOf(db,phone))<1)return 'Bot staff only.';
 const found=targetPlayer(db,target);if(!found)return 'Player not found.';
 if(found.player.activeEncounter)return 'Player is in battle.';
 ensureCollection(found.player);
 let healed=0;
 for(const id of found.player.party||[]){const dragon=found.player.dragons.find(x=>x&&String(x.id)===String(id));if(!dragon)continue;dragon.hp=dragon.maxHp||dragon.hp;healed++;}
 logStaff(db,phone,'staffheal',target);return healed?healed+' party dragon(s) recovered. Den dragons were not changed.':'That player has no party dragons to heal.';
 });return reply(result);
}};
