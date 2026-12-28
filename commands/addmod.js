import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff} from '../lib/admin.js';
export default {name:'addmod',aliases:['mod'],description:'Officer or Creator appoints a Mod for this bot instance',async execute({phone,reply,args,prefix}){
 const target=phoneDigits(args.filter(x=>x!=='|')[0]||''),flags=args.slice(1).map(x=>x.toLowerCase()),override=flags.includes('override'),withheld=flags.includes('banwitheld');
 if(target.length<8||target.length>15)return reply('Usage: '+prefix+'addmod <country-code+number> [banwitheld override]');
 const result=await updateDatabase(db=>{
  staffState(db);const actor=roleOf(db,phone);
  if(!['officer','creator'].includes(actor))return 'Only an Officer or Creator can appoint Mods. Mods cannot promote anyone; Owners do not appoint Mods through this command.';
  if(override||withheld){if(actor!=='creator'||!override||!withheld)return 'Only Creator can use both banwitheld and override together.';const d=db.staffDiscipline[target]||{banCount:0};d.banCount=0;delete d.promotionLockedUntil;delete d.lastStaffBanAt;db.staffDiscipline[target]=d;delete db.botBans[target];db.botMods=db.botMods.filter(x=>x!==target);db.botOwners=db.botOwners.filter(x=>x!==target);db.botOfficers=db.botOfficers.filter(x=>x!==target);db.botMods.push(target);logStaff(db,phone,'creator override',target+' restored as mod');return '✅ Creator override complete. Mod status restored and promotion restriction cleared.';}
  if(db.staffDiscipline[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now())return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
  const current=roleOf(db,target);if(['creator','officer','owner'].includes(current))return 'Cannot assign Mod to someone with '+current+' role.';
  if(current==='mod')return 'That player is already a Mod on this bot.';
  db.botMods.push(target);logStaff(db,phone,'addmod',target);return '✅ Mod appointed for this COCO bot instance. They have no promotion permissions.';
 });return reply(result);
}};