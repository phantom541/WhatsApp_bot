import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff} from '../lib/admin.js';
const CREATOR_NUMBER='26778838817';
function targetNumber(args,message){
 const mentioned=message?.message?.extendedTextMessage?.contextInfo?.mentionedJid||[];
 const jid=mentioned.find(x=>String(x).endsWith('@s.whatsapp.net'));
 return phoneDigits(jid||args[0]||'');
}
export default {
 name:'evalgrant',
 aliases:['grant-eval'],
 description:'Creator-only grant of eval access to a player',
 async execute({phone,reply,args,message,prefix}){
  if(phoneDigits(phone)!==CREATOR_NUMBER&&roleOf(await (await import('../lib/database.js')).readDatabase(),phone)!=='creator')return reply('⛔ Only the Creator can grant eval access.');
  const target=targetNumber(args,message);
  if(target.length<8||target.length>15)return reply('Reply to a player or mention them. Usage: '+prefix+'evalgrant @player');
  const result=await updateDatabase(db=>{
   if(phoneDigits(phone)!==CREATOR_NUMBER&&roleOf(db,phone)!=='creator')return 'Creator access only.';
   db.evalAllowed||=[];
   if(db.evalAllowed.includes(target))return 'That player already has eval access.';
   if(roleOf(db,target)==='creator')return 'Creator already has permanent eval access.';
   db.evalAllowed.push(target);
   logStaff(db,phone,'eval-access-grant',target);
   return '✅ Full eval access granted to player ending in '+target.slice(-4)+'. They can execute JavaScript with the bot process and filesystem privileges.';
  });
  return reply(result);
 }
};
