import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'link',aliases:['invite','grouplink'],description:'Get the group invite link',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{return reply('🔗 Group invite link:\nhttps://chat.whatsapp.com/'+await sock.groupInviteCode(auth.jid));}
 catch(error){console.error('Group link failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
