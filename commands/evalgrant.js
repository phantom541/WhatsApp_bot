import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff,targetFromMessage,targetPlayer} from '../lib/admin.js';
const CREATOR_NUMBER='26775949123';
export default {
 name:'evalgrant',
 aliases:['grant-eval'],
 description:'Creator-only grant of eval access to a player',
 async execute({phone,reply,args,message,prefix}){
  const initialDb=await readDatabase();
  if(phoneDigits(phone)!==CREATOR_NUMBER&&!['owner','creator'].includes(roleOf(initialDb,phone)))return reply('⛔ Only an Owner or the Creator can grant eval access.');
  const resolved=targetFromMessage(message,args),found=targetPlayer(initialDb,resolved.target);
  const target=phoneDigits(found?.player?.phoneNumber)||phoneDigits(resolved.target);
  if(!found||target.length<8||target.length>15)return reply('Tag a registered player or reply to their message. Usage: '+prefix+'evalgrant @player');
  const result=await updateDatabase(db=>{
   if(phoneDigits(phone)!==CREATOR_NUMBER&&!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator access only.';
   const current=targetPlayer(db,resolved.target),number=phoneDigits(current?.player?.phoneNumber)||target;
   db.evalAllowed||=[];
   if(db.evalAllowed.includes(number))return 'That player already has eval access.';
   if(roleOf(db,number)==='creator')return 'Creator already has permanent eval access.';
   db.evalAllowed.push(number);
   logStaff(db,phone,'eval-access-grant',number);
   return '✅ Eval access granted to player ending in '+number.slice(-4)+'.';
  });
  return reply(result);
 }
};
