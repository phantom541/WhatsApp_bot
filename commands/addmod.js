import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {staffState,logStaff,targetFromMessage,targetPlayer} from '../lib/admin.js';
export default {name:'addmod',aliases:['mod'],description:'Officer or Creator appoints a Mod for this bot instance',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),query=resolved.target,flags=(resolved.fromContext?resolved.args:resolved.args.slice(1)).map(x=>x.toLowerCase()),override=flags.includes('override'),withheld=flags.includes('banwitheld');
 if(!query)return reply('Usage: '+prefix+'addmod @player [banwitheld override] (or reply to them)');
 const result=await updateDatabase(db=>{
  staffState(db);const actor=roleOf(db,phone),found=targetPlayer(db,query),target=found?(phoneDigits(found.player.phoneNumber)||phoneDigits(found.jid)):phoneDigits(query);
  if(!found||target.length<8)return 'Target must be a registered player. Tag them or reply to their message.';
  if(!['officer','owner','creator'].includes(actor))return 'Only an Officer, Owner, or Creator can appoint Mods.';
  if(override||withheld){if(!['owner','creator'].includes(actor)||!override||!withheld)return 'Only an Owner or the Creator can use both banwitheld and override together.';const d=db.staffDiscipline[target]||{banCount:0};d.banCount=0;delete d.promotionLockedUntil;delete d.lastStaffBanAt;db.staffDiscipline[target]=d;delete db.botBans[target];db.botMods=db.botMods.filter(x=>x!==target);db.botOwners=db.botOwners.filter(x=>x!==target);db.botOfficers=db.botOfficers.filter(x=>x!==target);db.botMods.push(target);logStaff(db,phone,'creator override',target+' restored as mod');return '✅ Creator override complete. Mod status restored and promotion restriction cleared.';}
  if(db.staffDiscipline[target]?.promotionLockedUntil&&Date.parse(db.staffDiscipline[target].promotionLockedUntil)>Date.now())return '⛔ Promotion restricted until '+db.staffDiscipline[target].promotionLockedUntil+'. Creator override required.';
  const current=roleOf(db,target);if(['creator','officer','owner'].includes(current))return 'Cannot assign Mod to someone with '+current+' role.';
  if(current==='mod')return 'That player is already a Mod on this bot.';
  db.botMods.push(target);logStaff(db,phone,'addmod',target);return '✅ Mod appointed for this COCO bot instance. They have no promotion permissions.';
 });return reply(result);
}};