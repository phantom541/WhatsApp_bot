import {updateDatabase} from '../lib/database.js';
import {roleOf,ensureRoles} from '../lib/roles.js';
import {logStaff,staffState} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'staff',description:'Manage bot staff roles by authority level',async execute({phone,reply,args,prefix}){
 const clean=args.filter(x=>x!=='|'),action=(clean[0]||'').toLowerCase(),kind=(clean[1]||'').toLowerCase(),target=phoneDigits(clean[2]);
 if(action==='list'){
  const result=await updateDatabase(db=>{
   staffState(db);ensureRoles(db);
   if(!['creator','officer','owner','mod'].includes(roleOf(db,phone)))return '⛔ Staff list is restricted to bot staff.';
   const lines=['👑 *COCO STAFF ROLE LIST*','', '*CREATOR*','• 26778838817','', '*OWNERS*',...(db.botOwners.length?db.botOwners.map(n=>'• '+n):['• None']),'', '*OFFICERS*',...(db.botOfficers.length?db.botOfficers.map(n=>'• '+n):['• None']),'', '*MODS*',...(db.botMods.length?db.botMods.map(n=>'• '+n):['• None'])];
   return lines.join('\\n');
  });return reply(result);
 }
 if(!['add','remove'].includes(action)||!['officer','mod','owner'].includes(kind)||target.length<8||target.length>15)return reply('Usage: '+prefix+'staff list | '+prefix+'staff add|remove officer|mod|owner <country-code+number>');
 const result=await updateDatabase(db=>{
  staffState(db);ensureRoles(db);const actor=roleOf(db,phone),other=roleOf(db,target);
  if(kind==='officer'&&actor!=='creator')return 'Bot staff permissions required. Only the Creator can appoint or remove Officers.';
  if(kind==='owner'&&actor!=='creator')return 'Bot staff permissions required. Only the Creator can appoint or remove Owners.';
  if(kind==='mod'&&!['officer','creator'].includes(actor))return 'Bot staff permissions required. Only an Officer or Creator can appoint or remove Mods. Mods cannot promote anyone.';
  if(other==='creator'||other==='officer'&&actor!=='creator'||other==='owner'&&actor!=='creator')return 'That staff member is protected from your role.';
  if(action==='add'){
   if(db.staffDiscipline?.[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now())return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
   if(other!=='player')return 'User already has a staff role.';
   const list=kind==='officer'?db.botOfficers:kind==='mod'?db.botMods:db.botOwners;if(!list.includes(target))list.push(target);
  }else{const list=kind==='officer'?db.botOfficers:kind==='mod'?db.botMods:db.botOwners;const index=list.indexOf(target);if(index<0)return 'That role was not found.';list.splice(index,1);}
  logStaff(db,phone,'staff '+action,kind+' '+target);return '✅ '+kind.toUpperCase()+' '+(action==='add'?'assigned':'removed')+'.';
 });return reply(result);
}};