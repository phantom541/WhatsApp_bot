import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'revoke',aliases:['resetlink','revokelink'],description:'Reset the group invite link',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 try{await sock.groupRevokeInvite(auth.jid);return reply('✅ Previous invite link revoked.');}
 catch(error){console.error('Group revoke failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
