import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'add',aliases:['addmember','inviteuser'],description:'Add a person to the group by phone number',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const raw=String(args[0]||'').replace(/\D/g,'');
 if(!/^\d{8,15}$/.test(raw))return reply('Usage: '+prefix+'add <number with country code>');
 try{
  await sock.groupParticipantsUpdate(auth.jid,[raw+'@s.whatsapp.net'],'add');
  return reply('✅ Added +'+raw+' to the group.');
 }catch(error){console.error('Group add failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
