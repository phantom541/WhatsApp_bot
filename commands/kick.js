import {getGroupAuth, requireBotAdmin, targetMember, isGroupAdmin, jidDigits} from '../lib/group-tools.js';
export default {name:'kick',aliases:['kickmember','removeuser'],description:'Remove a member from the group',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{
  const member=targetMember(message,args,auth.participants);
  if(!member)return reply('Mention or reply to the member you want to remove.');
  if(jidDigits(member.id)===jidDigits(auth.bot?.id))return reply('I cannot remove myself.');
  if(isGroupAdmin(member))return reply('Demote a group admin first before removing them.');
  await sock.groupParticipantsUpdate(auth.jid,[member.id],'remove');
  return reply('✅ Removed '+jidDigits(member.id)+' from the group.');
 }catch(error){console.error('Group kick failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
