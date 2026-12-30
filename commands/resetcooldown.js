import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {clearAllCooldowns} from '../lib/cooldowns.js';
export default {name:'resetcooldown',description:'Reset all player command cooldowns',async execute({phone,reply,args,prefix}){
 const target=phoneDigits(args[0]);if(target.length<8)return reply('Usage: '+prefix+'resetcooldown NUMBER');
 const r=await updateDatabase(db=>{
 if(roleRank(roleOf(db,phone))<2)return 'Bot owner or creator required.';
 const found=targetPlayer(db,target);if(!found)return 'Player not found.';
 clearAllCooldowns(found.player,['lastHuntAt','lastRestAt','lastSpawnAt','lastSlotAt','lastPartyHealAt','lastTriviaAt']);
 logStaff(db,phone,'resetcooldown',target);return '⏳ Rider cooldowns cleared.';
 });return reply(r);
}};
