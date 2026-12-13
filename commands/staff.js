import {updateDatabase} from '../lib/database.js';
import {roleOf,ensureRoles} from '../lib/roles.js';
import {logStaff,staffState} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'staff',description:'Manage bot staff roles',async execute({phone,reply,args,prefix}){
 const clean=args.filter(x=>x!=='|'),action=(clean[0]||'').toLowerCase(),kind=(clean[1]||'').toLowerCase(),target=phoneDigits(clean[2]);
 if(!['add','remove'].includes(action)||!['officer','mod','owner'].includes(kind)||target.length<8||target.length>15)
  return reply('Usage: '+prefix+'staff add|remove officer|mod|owner 267XXXXXXXX');
 const result=await updateDatabase(db=>{
  staffState(db);ensureRoles(db);
  const actor=roleOf(db,phone),other=roleOf(db,target),creator=actor==='creator',officer=actor==='officer',owner=actor==='owner';
  if(kind==='officer'&&!creator)return 'Only the Creator can appoint or remove Officers.';
  if(!creator&&!officer&&!owner)return 'Owner, Officer or Creator permissions required.';
  if(owner&&kind!=='mod')return 'Owners can manage Mods only.';
  if(other==='creator'||other==='officer'&&!creator)return 'That staff member is protected from your role.';
  if(action==='add'){
   const discipline=db.staffDiscipline?.[target];
   if(discipline?.promotionLockedUntil&&Date.parse(discipline.promotionLockedUntil)>Date.now()&&kind!=='officer')
    return creator?'Use '+prefix+'addmod or '+prefix+'addowner with banwitheld override to restore this person.':'⛔ This person is promotion-restricted until '+discipline.promotionLockedUntil+'. Only the Creator can override it.';
   if(other==='mod'&&kind==='owner'){db.botMods=db.botMods.filter(x=>x!==target);}
   else if(other==='owner'&&kind==='mod'){if(!creator&&!officer)return 'Insufficient permissions.';db.botOwners=db.botOwners.filter(x=>x!==target);}
   else if(other!=='player')return 'User already has a staff role.';
   const list=kind==='officer'?db.botOfficers:kind==='mod'?db.botMods:db.botOwners;
   if(!list.includes(target))list.push(target);
  }else{
   const list=kind==='officer'?db.botOfficers:kind==='mod'?db.botMods:db.botOwners;
   const index=list.indexOf(target);if(index<0)return 'That role was not found.';
   list.splice(index,1);
  }
  logStaff(db,phone,'staff '+action,kind+' '+target);
  return '✅ '+kind.toUpperCase()+' role '+(action==='add'?'assigned':'removed')+'.';
 });
 return reply(result);
}};