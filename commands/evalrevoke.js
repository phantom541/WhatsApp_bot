import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff,targetFromMessage,targetPlayer} from '../lib/admin.js';
export default {
 name:'evalrevoke',
 aliases:['revoke-eval'],
 description:'Creator-only revoke eval access from a player',
 async execute({phone,reply,args,message,prefix}){
  const initialDb=await readDatabase();
  if(!['owner','creator'].includes(roleOf(initialDb,phone)))return reply('⛔ Only an Owner or the Creator can revoke eval access.');
  const resolved=targetFromMessage(message,args),found=targetPlayer(initialDb,resolved.target);
  const target=phoneDigits(found?.player?.phoneNumber)||phoneDigits(resolved.target);
  if(!found||target.length<8||target.length>15)return reply('Tag a registered player or reply to their message. Usage: '+prefix+'evalrevoke @player');
  const result=await updateDatabase(db=>{
   if(!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator access only.';
   const current=targetPlayer(db,resolved.target),number=phoneDigits(current?.player?.phoneNumber)||target;
   db.evalAllowed||=[];
   const index=db.evalAllowed.indexOf(number);
   if(index<0)return 'That player does not have eval access.';
   db.evalAllowed.splice(index,1);
   logStaff(db,phone,'eval-access-revoke',number);
   return '✅ Eval access revoked from player ending in '+number.slice(-4)+'.';
  });
  return reply(result);
 }
};
