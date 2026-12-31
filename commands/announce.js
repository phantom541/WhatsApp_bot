import {readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const pendingAnnouncements=new Map();
const CONFIRM_WINDOW=60_000;

export default {
 name:'announce',
 aliases:['announcement','broadcast'],
 description:'Preview and confirm a creator announcement to every group COCO has joined',
 async execute({phone,reply,args,prefix,sock}){
  if(!['owner','creator'].includes(roleOf(await readDatabase(),phone))){
   return reply('⛔ Only an Owner or the Creator can send group-wide announcements.');
  }
  const action=(args[0]||'').toLowerCase();
  const key=String(phone||'creator');
  if(action==='cancel'){
   pendingAnnouncements.delete(key);
   return reply('✖️ Announcement cancelled. Nothing was sent.');
  }
  if(action==='confirm'){
   const pending=pendingAnnouncements.get(key);
   if(!pending||pending.expiresAt<=Date.now()){
    pendingAnnouncements.delete(key);
    return reply('⌛ No active announcement preview. Create one with '+prefix+'announce Your message.');
   }
   // Consume the confirmation before sending so a repeated command cannot duplicate the broadcast.
   pendingAnnouncements.delete(key);
   let groups;
   try{groups=await sock.groupFetchAllParticipating();}
   catch(error){
    console.error('Announcement group-list lookup failed:',error?.message||error);
    return reply('⚠️ COCO could not retrieve its group list. No announcements were sent.');
   }
   const groupIds=Object.keys(groups||{}).filter(jid=>jid.endsWith('@g.us'));
   if(!groupIds.length)return reply('📭 COCO is not currently in any groups. Nothing was sent.');
   await reply('📡 Broadcast started. COCO will send the confirmed announcement to '+groupIds.length+' groups.');
   const message='📢 *COCO OFFICIAL ANNOUNCEMENT*\n\n'+pending.announcement+'\n\n━━━━━━━━━━━━━━━━━━\n🤖 _Sent by COCO Creator_';
   let sent=0,failed=0;
   for(const jid of groupIds){
    try{await sock.sendMessage(jid,{text:message});sent++;}
    catch(error){failed++;console.error('Announcement delivery failed for a group:',jid,error?.message||error);}
    await sleep(1200);
   }
   return reply('📣 *ANNOUNCEMENT DELIVERY REPORT*\n\n✅ Delivered: '+sent+' groups\n⚠️ Failed: '+failed+' groups\n📡 Groups found: '+groupIds.length+'\n\n'+(failed?'Some groups could not receive the announcement.':'All available groups received the announcement.'));
  }

  const announcement=args.join(' ').trim();
  if(!announcement){
   return reply('📣 *COCO GROUP ANNOUNCEMENT*\n\nUsage: *'+prefix+'announce Your announcement here*\nThen review the preview and use *'+prefix+'announce confirm* to send, or *'+prefix+'announce cancel* to discard.\n\nNothing is sent until you confirm.');
  }
  if(announcement.length>3000){
   return reply('⚠️ Announcement is too long. Keep it under 3,000 characters.');
  }
  let groups;
  try{groups=await sock.groupFetchAllParticipating();}
  catch(error){
   console.error('Announcement preview group-list lookup failed:',error?.message||error);
   return reply('⚠️ COCO could not retrieve its group list. No announcement preview was created.');
  }
  const groupCount=Object.keys(groups||{}).filter(jid=>jid.endsWith('@g.us')).length;
  if(!groupCount)return reply('📭 COCO is not currently in any groups.');
  pendingAnnouncements.set(key,{announcement,expiresAt:Date.now()+CONFIRM_WINDOW});
  return reply('╭─── 📣 *ANNOUNCEMENT PREVIEW* ───╮\n\n'+announcement+'\n\n╰────────────────────╯\n\n📡 Target groups: '+groupCount+'\n⏳ Confirmation expires in 60 seconds.\n\n✅ Send: *'+prefix+'announce confirm*\n✖️ Cancel: *'+prefix+'announce cancel*\n\n_No groups have received this message yet._');
 }
};
