import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff} from '../lib/admin.js';
export default {name:'addowner',aliases:['appointowner'],description:'Owner or Creator appoints a bot Owner',async execute({phone,reply,args,prefix}){
 const target=phoneDigits(args.filter(x=>x!=='|')[0]||''),flags=args.slice(1).map(x=>x.toLowerCase()),override=flags.includes('override'),withheld=flags.includes('banwitheld');
 if(target.length<8||target.length>15)return reply('Usage: '+prefix+'addowner <country-code+number> [banwitheld override]');
 const result=await updateDatabase(db=>{
  staffState(db);const actor=roleOf(db,phone);if(!['owner','creator'].includes(actor))return 'Only an Owner or the Creator can appoint Owners.';
  if(override||withheld){if(!override||!withheld)return 'Creator override requires both banwitheld and override.';const d=db.staffDiscipline[target]||{banCount:0};d.banCount=0;delete d.promotionLockedUntil;delete d.lastStaffBanAt;db.staffDiscipline[target]=d;delete db.botBans[target];db.botMods=db.botMods.filter(x=>x!==target);db.botOwners=db.botOwners.filter(x=>x!==target);db.botOfficers=db.botOfficers.filter(x=>x!==target);db.botOwners.push(target);logStaff(db,phone,'creator override',target+' restored as owner');return '✅ Creator override restored Owner status and cleared the promotion restriction.';}
  if(db.staffDiscipline[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now())return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
  const current=roleOf(db,target);if(['creator','officer','owner'].includes(current))return 'Cannot assign Owner to someone with '+current+' role.';
  db.botMods=db.botMods.filter(x=>x!==target);db.botOwners.push(target);logStaff(db,phone,'addowner',target);return '✅ Owner appointed. Staff promotion remains Creator-controlled.';
 });return reply(result);
}};