import {getGroupAuth,requireBotAdmin} from '../lib/group-tools.js';
import {targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'add',aliases:['addmember','inviteuser'],description:'Add a tagged, replied-to or phone-number contact to the group',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const resolved=targetFromMessage(message,args),raw=String(resolved.target||'').trim();
 const digits=phoneDigits(raw);
 const target=raw.endsWith('@s.whatsapp.net')||raw.endsWith('@lid')?raw:(/^\d{8,15}$/.test(digits)?digits+'@s.whatsapp.net':null);
 if(!target)return reply('Usage: '+prefix+'add @contact, reply to their message with '+prefix+'add, or use a country-code number if they are not taggable.');
 try{
  await sock.groupParticipantsUpdate(auth.jid,[target],'add');
  return reply('✅ Group invitation sent to the selected contact.');
 }catch(error){console.error('Group add failed:',error?.message||error);return reply('WhatsApp rejected the group action. The contact may already be in the group, the number may be invalid, or the bot may lack group-admin permissions.');}
}};
