import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff} from '../lib/admin.js';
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
 name:'evalrevoke',
 aliases:['revoke-eval'],
 description:'Creator-only revoke eval access from a player',
 async execute({phone,reply,args,message,prefix}){
  if(!['owner','creator'].includes(roleOf(await readDatabase(),phone)))return reply('⛔ Only an Owner or the Creator can revoke eval access.');
  const target=targetNumber(args,message);
  if(target.length<8||target.length>15)return reply('Reply directly to the player or mention them. Usage: '+prefix+'evalrevoke @player\nIf WhatsApp sends a hidden LID instead of a phone JID, use the player phone number with country code.');
  const result=await updateDatabase(db=>{
   if(!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator access only.';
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