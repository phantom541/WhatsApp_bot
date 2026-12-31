import {getGroupAuth, requireBotAdmin, targetMember, isGroupAdmin, jidDigits} from '../lib/group-tools.js';
export default {name:'promote',aliases:['makeadmin','promoteadmin'],description:'Make a member a group admin',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{
  const member=targetMember(message,args,auth.participants);
  if(!member)return reply('Mention or reply to the member you want to promote.');
  if(isGroupAdmin(member))return reply('Member is already an admin.');
  await sock.groupParticipantsUpdate(auth.jid,[member.id],'promote');
  return reply('✅ '+jidDigits(member.id)+' is now a group admin.');
 }catch(error){console.error('Group promote failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
