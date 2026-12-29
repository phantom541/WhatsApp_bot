import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf,canManage,ensureRoles,creators} from '../lib/roles.js';
import {logStaff,staffState} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

export default {
 name:'staff',
 description:'Manage bot staff roles by strict top-down authority',
 async execute({phone,reply,args,prefix}){
  const clean=args.filter(x=>x!=='|'),action=(clean[0]||'').toLowerCase(),kind=(clean[1]||'').toLowerCase(),target=phoneDigits(clean[2]);
  if(action==='list'){
   const db=await readDatabase();
   if(!['creator','owner','officer','mod'].includes(roleOf(db,phone)))return reply('⛔ Staff list is restricted to bot staff.');
   const owners=db.botOwners||[],officers=db.botOfficers||[],mods=db.botMods||[];
   const lines=[
    '👑 *COCO STAFF ROLE LIST*','',
    '*CREATOR*',...creators().map(n=>'• '+n),'',
    '*OWNERS*',...(owners.length?owners.map(n=>'• '+n):['• None']),'',
    '*OFFICERS*',...(officers.length?officers.map(n=>'• '+n):['• None']),'',
    '*MODS*',...(mods.length?mods.map(n=>'• '+n):['• None'])
   ];
   return reply(lines.join('\n'));
  }
  if(!['add','remove'].includes(action)||!['owner','officer','mod'].includes(kind)||target.length<8||target.length>15){
   return reply('Usage: '+prefix+'staff list | '+prefix+'staff add|remove owner|officer|mod <country-code+number>');
  }
  const result=await updateDatabase(db=>{
   staffState(db);ensureRoles(db);
   const actor=roleOf(db,phone),other=roleOf(db,target);
   if(!canManage(actor,kind))return 'Bot staff permissions required. Your role ('+actor+') cannot manage '+kind+'s.';
   if(other!=='player'&&!canManage(actor,other))return 'That staff member is protected from your role.';
   const list=kind==='owner'?db.botOwners:kind==='officer'?db.botOfficers:db.botMods;
   if(action==='add'){
    if(db.staffDiscipline?.[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now()){
     return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
    }
    if(other!=='player')return 'User already has a staff role ('+other+'). Remove it first.';
    if(!list.includes(target))list.push(target);
   }else{
    const index=list.indexOf(target);
    if(index<0)return 'That role was not found.';
    list.splice(index,1);
   }
   logStaff(db,phone,'staff '+action,kind+' '+target);
   return '✅ '+kind.toUpperCase()+' '+(action==='add'?'assigned':'removed')+'.';
  });
  return reply(result);
 }
};
