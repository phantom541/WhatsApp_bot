import {getGroupAuth, requireBotAdmin, targetMember, isGroupAdmin, jidDigits} from '../lib/group-tools.js';
export default {name:'demote',aliases:['removeadmin','demoteadmin'],description:'Remove group admin rights from a member',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{
  const member=targetMember(message,args,auth.participants);
  if(!member)return reply('Mention or reply to the admin you want to demote.');
  if(!isGroupAdmin(member))return reply('Member is not an admin.');
  await sock.groupParticipantsUpdate(auth.jid,[member.id],'demote');
  return reply('✅ '+jidDigits(member.id)+' is no longer a group admin.');
 }catch(error){console.error('Group demote failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
