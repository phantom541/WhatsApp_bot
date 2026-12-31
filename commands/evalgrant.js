import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff} from '../lib/admin.js';
const CREATOR_NUMBER='26775949123';
function unwrap(value){
 let current=value;
 for(let i=0;i<5;i++){
  const next=current?.ephemeralMessage?.message||current?.viewOnceMessage?.message||current?.viewOnceMessageV2?.message||current?.documentWithCaptionMessage?.message;
  if(!next)break;
  current=next;
 }
 return current||{};
}
function targetNumber(args,message){
 const root=unwrap(message?.message);
 const contexts=[
  root?.extendedTextMessage?.contextInfo,
  root?.imageMessage?.contextInfo,
  root?.videoMessage?.contextInfo,
  root?.documentMessage?.contextInfo,
  root?.buttonsResponseMessage?.contextInfo,
  root?.listResponseMessage?.contextInfo
 ].filter(Boolean);
 for(const context of contexts){
  const mention=(context.mentionedJid||[]).find(jid=>typeof jid==='string'&&jid.endsWith('@s.whatsapp.net'));
  if(mention)return phoneDigits(mention);
  const quoted=context.participantPn||context.participant;
  if(typeof quoted==='string'&&quoted.endsWith('@s.whatsapp.net'))return phoneDigits(quoted);
 }
 const tagged=String(args[0]||'').match(/(?:\+?\d{8,15})(?:@s\.whatsapp\.net)?/);
 return tagged?phoneDigits(tagged[0]):'';
}
export default {
 name:'evalgrant',
 aliases:['grant-eval'],
 description:'Creator-only grant of eval access to a player',
 async execute({phone,reply,args,message,prefix}){
  const initialDb=await readDatabase();
  if(phoneDigits(phone)!==CREATOR_NUMBER&&!['owner','creator'].includes(roleOf(initialDb,phone)))return reply('⛔ Only an Owner or the Creator can grant eval access.');
  const target=targetNumber(args,message);
  if(target.length<8||target.length>15)return reply('Reply directly to the player or mention them. Usage: '+prefix+'evalgrant @player\nIf WhatsApp sends a hidden LID instead of a phone JID, use the player phone number with country code.');
  const result=await updateDatabase(db=>{
   if(phoneDigits(phone)!==CREATOR_NUMBER&&!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator access only.';
   db.evalAllowed||=[];
   if(db.evalAllowed.includes(target))return 'That player already has eval access.';
   if(roleOf(db,target)==='creator')return 'Creator already has permanent eval access.';
   db.evalAllowed.push(target);
   logStaff(db,phone,'eval-access-grant',target);
   return '✅ Eval access granted to player ending in '+target.slice(-4)+'.';
  });
  return reply(result);
 }
};