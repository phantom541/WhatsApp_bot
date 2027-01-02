// Explicit-command-only WhatsApp group administration.
import {phoneDigits} from '../lib/identity.js';
import {roleOf} from '../lib/roles.js';
import {readDatabase} from '../lib/database.js';
import {targetMember,isGroupAdmin,jidDigits} from '../lib/group-tools.js';

const admin=isGroupAdmin;
export default {name:'group',description:'Manual group administration for WhatsApp admins and authorised COCO staff',async execute({sock,message,reply,args,prefix,phone}){
 const jid=message.key.remoteJid;
 if(!jid?.endsWith('@g.us'))return reply('This command only works inside a WhatsApp group.');
 const action=(args[0]||'help').toLowerCase();
 const help='GROUP ADMIN COMMANDS (manual only)\n'+['open - allow all members to send messages','close - admins-only messages','unlock - allow members to edit group info','lock - admins-only group info edits','kick @member - remove member','promote @member - make group admin','demote @member - remove admin','invite - get invite link','revoke - reset invite link','subject New group name','desc New group description','announce Text - send an admin announcement','info - group summary'].map(x=>prefix+'group '+x).join('\n');
 if(action==='help')return reply(help);
 const metadata=await sock.groupMetadata(jid),participants=metadata.participants||[];
 const botId=sock.user?.id,bot=participants.find(p=>jidDigits(p.id)===jidDigits(botId));
 const actorId=message.key.participantPn||message.key.participant||message.key.remoteJid;
 const actor=participants.find(p=>p.id===actorId||jidDigits(p.id)===jidDigits(actorId));
 const staff=['creator','owner','officer','mod'].includes(roleOf(await readDatabase(),phone));
 if(!admin(actor)&&!staff)return reply('Only WhatsApp group admins or authorised COCO staff can use this command.');
 if(!admin(bot))return reply('Make Dragon Bot a WhatsApp group admin first.');
 const target=targetMember(message,args.slice(1),participants),targetActions=['kick','promote','demote'];
 if(targetActions.includes(action)){
  if(!target)return reply('Mention or reply to a member in this group.');
  if(jidDigits(target.id)===jidDigits(botId))return reply('Cannot target the bot.');
  if(action==='kick'&&admin(target))return reply('Demote a group admin first before removing them.');
  if(action==='promote'&&admin(target))return reply('Member is already an admin.');
  if(action==='demote'&&!admin(target))return reply('Member is not an admin.');
 }
 try{
  switch(action){
   case 'open':await sock.groupSettingUpdate(jid,'not_announcement');return reply('🔓 Group opened to all members.');
   case 'close':await sock.groupSettingUpdate(jid,'announcement');return reply('🔒 Group closed: admins can send messages.');
   case 'lock':await sock.groupSettingUpdate(jid,'locked');return reply('🔒 Group information locked.');
   case 'unlock':await sock.groupSettingUpdate(jid,'unlocked');return reply('🔓 Members can edit group information.');
   case 'kick':case 'promote':case 'demote':
    await sock.groupParticipantsUpdate(jid,[target.id],action==='kick'?'remove':action);
    return reply('Group '+action+' completed for '+jidDigits(target.id)+'.');
   case 'invite':return reply('Group invite link: https://chat.whatsapp.com/'+await sock.groupInviteCode(jid));
   case 'revoke':await sock.groupRevokeInvite(jid);return reply('Previous group invite link revoked.');
   case 'subject':{const name=args.slice(1).join(' ').trim();if(!name||name.length>100)return reply('Usage: '+prefix+'group subject New name (max 100 characters)');await sock.groupUpdateSubject(jid,name);return reply('Group name updated.');}
   case 'desc':{const description=args.slice(1).join(' ').trim();if(!description||description.length>2048)return reply('Usage: '+prefix+'group desc New description');await sock.groupUpdateDescription(jid,description);return reply('Group description updated.');}
   case 'announce':{const announcement=args.slice(1).join(' ').trim();if(!announcement||announcement.length>2000)return reply('Usage: '+prefix+'group announce Your message');return sock.sendMessage(jid,{text:'📢 *GROUP ANNOUNCEMENT*\n'+announcement},{quoted:message});}
   case 'info':return reply('GROUP INFO\nName: '+metadata.subject+'\nMembers: '+participants.length+'\nAdmins: '+participants.filter(admin).length+'\nGroup ID: '+jid);
   default:return reply(help);
  }
 }catch(error){console.error('Group admin action failed:',error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
