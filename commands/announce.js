import {readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export default {
 name:'announce',
 aliases:['announcement','broadcast'],
 description:'Send a creator announcement to every group COCO has joined',
 async execute({phone,reply,args,prefix,sock}){
  if(roleOf(await readDatabase(),phone)!=='creator'){
   return reply('⛔ Only the Creator can send group-wide announcements.');
  }
  const announcement=args.join(' ').trim();
  if(!announcement){
   return reply('📣 *COCO GROUP ANNOUNCEMENT*\n\nUsage: *'+prefix+'announce Your announcement here*\n\nThis sends your message to every group COCO is currently in.');
  }
  if(announcement.length>3000){
   return reply('⚠️ Announcement is too long. Keep it under 3,000 characters.');
  }
  let groups;
  try{
   groups=await sock.groupFetchAllParticipating();
  }catch(error){
   console.error('Announcement group-list lookup failed:',error?.message||error);
   return reply('⚠️ COCO could not retrieve its group list. No announcements were sent.');
  }
  const groupIds=Object.keys(groups||{}).filter(jid=>jid.endsWith('@g.us'));
  if(!groupIds.length)return reply('📭 COCO is not currently in any groups.');
  const message='📢 *COCO OFFICIAL ANNOUNCEMENT*\n\n'+announcement+'\n\n━━━━━━━━━━━━━━━━━━\n🤖 _Sent by COCO Creator_';
  let sent=0,failed=0;
  for(const jid of groupIds){
   try{
    await sock.sendMessage(jid,{text:message});
    sent++;
   }catch(error){
    failed++;
    console.error('Announcement delivery failed for a group:',jid,error?.message||error);
   }
   await sleep(1200);
  }
  return reply('📣 *ANNOUNCEMENT DELIVERY REPORT*\n\n✅ Delivered: '+sent+' groups\n⚠️ Failed: '+failed+' groups\n📡 Groups found: '+groupIds.length+'\n\n'+(failed?'Some groups could not receive the announcement.':'All available groups received the announcement.'));
 }
};
