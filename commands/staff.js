import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf,canManage,ensureRoles,creators} from '../lib/roles.js';
import {logStaff,staffState} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

export default {
 name:'staff',
 description:'Manage bot staff roles by strict top-down authority',
 async execute({phone,reply,args,prefix}){
  const clean=args.filter(x=>x!=='|'),action=(clean[0]||'').toLowerCase(),kind=(clean[1]||'').toLowerCase(),target=phoneDigits(clean[2]);
  const listKinds=['mods','officers','owners','creators'];
  if(action==='list'||listKinds.includes(action)){
   const filter=(listKinds.includes(action)?action:kind).toLowerCase().replace(/s$/,'');
   if(filter&&!['creator','owner','officer','mod'].includes(filter))return reply('Usage: '+prefix+'staff list [mods|officers|owners|creators]');
   const db=await readDatabase();
   if(!['creator','owner','officer','mod'].includes(roleOf(db,phone)))return reply('⛔ Staff list is restricted to bot staff.');
   const sections=[
    ['CREATOR',creators()],
    ['OWNERS',db.botOwners||[]],
    ['OFFICERS',db.botOfficers||[]],
    ['MODS',db.botMods||[]]
   ].filter(([title])=>!filter||title.toLowerCase()===filter+'s');
   const lines=['👑 *COCO STAFF ROLE LIST*',''];
   for(const [title,numbers] of sections)lines.push('*'+title+'*',...(numbers.length?numbers.map(n=>'• '+n):['• None']),'');
   return reply(lines.join('\n').trimEnd());
  }
  if(!['add','remove'].includes(action)||!['owner','officer','mod'].includes(kind)||target.length<8||target.length>15){
   return reply('Usage: '+prefix+'staff list [mods|officers|owners|creators] | '+prefix+'staff add|remove owner|officer|mod <country-code+number>');
  }
  const result=await updateDatabase(db=>{
   staffState(db);ensureRoles(db);
   const actor=roleOf(db,phone),other=roleOf(db,target);
   const ownerOverride=kind==='owner'&&['owner','creator'].includes(actor);
   if(!canManage(actor,kind)&&!ownerOverride)return 'Bot staff permissions required. Your role ('+actor+') cannot manage '+kind+'s.';
   if(other!=='player'&&!canManage(actor,other)&&!(actor==='owner'&&other==='owner'))return 'That staff member is protected from your role.';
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
