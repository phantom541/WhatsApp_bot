import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'unmute',aliases:['unmutegroup','allowall'],description:'Allow all members to send messages in the group',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{
  await sock.groupSettingUpdate(auth.jid,'not_announcement');
  return reply('🔊 Group unmuted: all members can send messages.');
 }catch(error){console.error('Group unmute failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
