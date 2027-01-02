import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf,canManage,ensureRoles,creators} from '../lib/roles.js';
import {logStaff,staffState,targetFromMessage,targetPlayer} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

export default {
 name:'staff',
 aliases:['mods','officers','owners','creators'],
 description:'Manage bot staff roles by strict top-down authority',
 async execute({phone,reply,args,prefix,sock,message,invokedName}){
  const clean=args.filter(x=>x!=='|'),action=(clean[0]||'').toLowerCase(),kind=(clean[1]||'').toLowerCase();
  const listKinds=['mods','officers','owners','creators'];
  const listAlias=listKinds.includes(String(invokedName||'').toLowerCase())?String(invokedName).toLowerCase():null;
  if(listAlias||action==='list'||listKinds.includes(action)){
   const filter=(listAlias|| (listKinds.includes(action)?action:kind)).toLowerCase().replace(/s$/,'');
   if(filter&&!['creator','owner','officer','mod'].includes(filter))return reply('Usage: '+prefix+'staff list [mods|officers|owners|creators]');
   const db=await readDatabase();
   if(!['creator','owner','officer','mod'].includes(roleOf(db,phone)))return reply('⛔ Staff list is restricted to bot staff.');
   const sections=[['CREATOR',creators()],['OWNERS',db.botOwners||[]],['OFFICERS',db.botOfficers||[]],['MODS',db.botMods||[]]].filter(([title])=>!filter||title.toLowerCase()===filter+'s');
   const lines=['👑 *COCO STAFF ROLE LIST*',''],mentions=[];
   for(const [title,numbers] of sections){
    lines.push('*'+title+'*');
    if(!numbers.length)lines.push('• None');
    else for(const number of numbers){
     const found=targetPlayer(db,number),jid=found?.jid||(number+'@s.whatsapp.net');
     mentions.push(jid);lines.push('• @'+phoneDigits(number));
    }
    lines.push('');
   }
   const text=lines.join('\n').trimEnd(),chat=message?.key?.remoteJid;
   if(sock&&chat&&mentions.length)return sock.sendMessage(chat,{text,mentions},{quoted:message});
   return reply(text);
  }
  const resolved=targetFromMessage(message,args.slice(2));
  const targetEntry=resolved.fromContext?{jid:resolved.target}:targetPlayer(await readDatabase(),resolved.target);
  const target=phoneDigits(targetEntry?.jid||resolved.target);
  if(!['add','remove'].includes(action)||!['owner','officer','mod'].includes(kind)||target.length<8||target.length>15){
   return reply('Usage: '+prefix+'staff list [mods|officers|owners|creators] | '+prefix+'staff add|remove owner|officer|mod @player (or reply to them)');
  }
  const result=await updateDatabase(db=>{
   staffState(db);ensureRoles(db);
   const resolvedTarget=targetEntry?.jid?targetPlayer(db,targetEntry.jid):targetPlayer(db,target);
   if(!resolvedTarget)return 'Target must be a registered player. Tag them or reply to their message.';
   const targetPhone=phoneDigits(resolvedTarget.player.phoneNumber)||phoneDigits(resolvedTarget.jid);
   const actor=roleOf(db,phone),other=roleOf(db,targetPhone);
   const ownerOverride=kind==='owner'&&['owner','creator'].includes(actor);
   if(!canManage(actor,kind)&&!ownerOverride)return 'Bot staff permissions required. Your role ('+actor+') cannot manage '+kind+'s.';
   if(other!=='player'&&!canManage(actor,other)&&!(actor==='owner'&&other==='owner'))return 'That staff member is protected from your role.';
   const list=kind==='owner'?db.botOwners:kind==='officer'?db.botOfficers:db.botMods;
   if(action==='add'){
    if(db.staffDiscipline?.[targetPhone]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[targetPhone].promotionLockedUntil)>Date.now())return '⛔ Promotion restricted until '+db.staffDiscipline[targetPhone].promotionLockedUntil+'. Creator override required.';
    if(other!=='player')return 'User already has a staff role ('+other+'). Remove it first.';
    if(!list.includes(targetPhone))list.push(targetPhone);
   }else{
    const index=list.indexOf(targetPhone);
    if(index<0)return 'That role was not found.';
    list.splice(index,1);
   }
   logStaff(db,phone,'staff '+action,kind+' '+targetPhone);
   return '✅ '+kind.toUpperCase()+' '+(action==='add'?'assigned':'removed')+'.';
  });
  return reply(result);
 }
};
