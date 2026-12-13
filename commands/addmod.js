import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff} from '../lib/admin.js';
const ROLE='mod';
export default {name:'addmod',aliases:['mod'],description:'Assign mod staff role',async execute({phone,reply,args,prefix}){
 const cleanArgs=args.filter(x=>x!=='|');const target=phoneDigits(cleanArgs[0]),flags=cleanArgs.slice(1).map(x=>x.toLowerCase());
 if(target.length<8||target.length>15)return reply('Usage: '+prefix+'addmod 267XXXXXXXX [banwitheld override]');
 const override=flags.includes('override'),withheld=flags.includes('banwitheld');
 const result=await updateDatabase(db=>{
  staffState(db);
  const actor=roleOf(db,phone);
  if(!['officer','owner','creator'].includes(actor))return 'Owner, Officer or Creator permissions required.';
  if(override||withheld){
   if(actor!=='creator'||!override||!withheld)return 'Only the Creator can use both banwitheld and override together.';
   const discipline=db.staffDiscipline[target]||{banCount:0};
   discipline.banCount=0;delete discipline.promotionLockedUntil;delete discipline.lastStaffBanAt;
   db.staffDiscipline[target]=discipline;
   delete db.botBans[target];
   db.botMods=db.botMods.filter(x=>x!==target);db.botOwners=db.botOwners.filter(x=>x!==target);db.botOfficers=db.botOfficers.filter(x=>x!==target);
   (ROLE==='mod'?db.botMods:db.botOwners).push(target);
   logStaff(db,phone,'creator override',target+' restored as '+ROLE+'; ban withheld; strike count reset');
   return '✅ Creator override complete. Previous bot ban withheld, '+ROLE+' status restored, promotion restriction removed and staff-ban count reset to zero.';
  }
  if(db.staffDiscipline[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now())
   return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
  const currentRole=roleOf(db,target);
  if(currentRole==='creator'||currentRole==='officer')return 'Cannot change that role.';
  if(actor==='owner'&&currentRole==='owner')return 'Owners can manage Mods only.';
  if(currentRole==='mod'&&ROLE==='owner')db.botMods=db.botMods.filter(x=>x!==target);
  else if(currentRole==='owner'&&ROLE==='mod')db.botOwners=db.botOwners.filter(x=>x!==target);
  else if(currentRole!=='player')return 'User already has a staff role.';
  const list=ROLE==='mod'?db.botMods:db.botOwners;if(!list.includes(target))list.push(target);
  logStaff(db,phone,'add'+ROLE,target);return '✅ '+ROLE.toUpperCase()+' role assigned.';
 });
 return reply(result);
}};