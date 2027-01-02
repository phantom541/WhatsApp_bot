import {readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
export default {name:'staffperks',description:'Show bot-wide role privileges',async execute({phone,reply,prefix}){
 const role=roleOf(await readDatabase(),phone);
 const lines=[
 'PLAYER: game commands, daily rewards, Mart and Shop.',
 'OFFICER: Mod-level staff tools; appoint, promote, demote, remove and ban Mods and Owners; cannot manage Officers or the Creator.',
 'BOT MOD: ban/unban, toggle bot, named dragon spawns, Berries/items grants, collection healing, inspect rider and faster hunting/spawning.',
 'BOT OWNER: all Mod perks, appoint/remove Mods, grant named dragons and reset player cooldowns.',
 'CREATOR: unrestricted access; appoint/remove Officers, assign/demote Owners and Mods, and override disciplinary restrictions.'
 ];
 return reply('🛡️ Your bot role: '+role.toUpperCase()+'\n'+lines.join('\n')+'\nMore: '+prefix+'h staff');
}};