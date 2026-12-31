import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'mute',aliases:['mutegroup','adminsonly'],description:'Only admins can send messages in the group',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{
  await sock.groupSettingUpdate(auth.jid,'announcement');
  return reply('🔇 Group muted: only admins can send messages.');
 }catch(error){console.error('Group mute failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
