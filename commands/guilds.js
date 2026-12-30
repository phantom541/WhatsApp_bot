import {readDatabase} from '../lib/database.js';
import {formatGuildDirectory,guildRows} from './guild.js';
export default {name:'guilds',aliases:['guilddirectory'],description:'List all guild names; use guild info <number|name> for details',async execute({reply,prefix}){
 const db=await readDatabase();
 return reply(formatGuildDirectory(db,guildRows(db),prefix));
}};
