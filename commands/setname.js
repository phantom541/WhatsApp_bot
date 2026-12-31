import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'setname',aliases:['setsubject','groupname'],description:'Change the group name',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const name=args.join(' ').trim();
 if(!name||name.length>100)return reply('Usage: '+prefix+'setname New group name (max 100 characters)');
 try{await sock.groupUpdateSubject(auth.jid,name);return reply('✅ Group name updated.');}
 catch(error){console.error('Group setname failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
