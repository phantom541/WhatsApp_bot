import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff} from '../lib/admin.js';
function targetNumber(args,message){
 const mentioned=message?.message?.extendedTextMessage?.contextInfo?.mentionedJid||[];
 const jid=mentioned.find(x=>String(x).endsWith('@s.whatsapp.net'));
 return phoneDigits(jid||args[0]||'');
}
export default {
 name:'evalrevoke',
 aliases:['revoke-eval'],
 description:'Creator-only revoke eval access from a player',
 async execute({phone,reply,args,message,prefix}){
  if(roleOf(await readDatabase(),phone)!=='creator')return reply('⛔ Only the Creator can revoke eval access.');
  const target=targetNumber(args,message);
  if(target.length<8||target.length>15)return reply('Reply to a player or mention them. Usage: '+prefix+'evalrevoke @player');
  const result=await updateDatabase(db=>{
   if(roleOf(db,phone)!=='creator')return 'Creator access only.';
   db.evalAllowed||=[];
   const index=db.evalAllowed.indexOf(target);
   if(index<0)return 'That player does not have eval access.';
   db.evalAllowed.splice(index,1);
   logStaff(db,phone,'eval-access-revoke',target);
   return '✅ Eval access revoked from player ending in '+target.slice(-4)+'.';
  });
  return reply(result);
 }
};
