import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {logStaff} from '../lib/admin.js';

export default {
 name:'groupmode',
 aliases:['groupbot'],
 description:'Enable or disable COCO in this group only',
 async execute({phone,reply,args,prefix,message}){
  const jid=message?.key?.remoteJid;
  if(!jid?.endsWith('@g.us'))return reply('⚠️ This command only works inside a WhatsApp group.');
  const mode=String(args[0]||'status').toLowerCase();
  if(!['on','off','status'].includes(mode))return reply('Usage: '+prefix+'groupmode on|off|status');
  const result=await updateDatabase(db=>{
   const role=roleOf(db,phone);
   if(roleRank(role)<1)return '⛔ Bot moderator role required.';
   db.botSettings||={enabled:true};
   db.botSettings.disabledGroups||={};
   const disabled=Boolean(db.botSettings.disabledGroups[jid]);
   if(mode==='status')return '⚙️ *COCO GROUP STATUS*\n\n🏷️ This group: '+(disabled?'🔴 OFF':'🟢 ON')+'\n🌐 Other groups and private chats are unaffected.';
   if(mode==='off')db.botSettings.disabledGroups[jid]=true;
   else delete db.botSettings.disabledGroups[jid];
   logStaff(db,phone,'groupmode',mode+' '+jid);
   return mode==='off'?'🔌 COCO has been deactivated in this group only. Other groups and private chats are unaffected.':'🟢 COCO has been activated in this group. Other groups and private chats are unaffected.';
  });
  return reply(result);
 }
};
