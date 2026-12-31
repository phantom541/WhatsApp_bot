import {getGroupAuth, requireBotAdmin} from '../lib/group-tools.js';
export default {name:'setdesc',aliases:['setdescription','groupdesc'],description:'Change the group description',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const description=args.join(' ').trim();
 if(!description||description.length>2048)return reply('Usage: '+prefix+'setdesc New group description');
 try{await sock.groupUpdateDescription(auth.jid,description);return reply('✅ Group description updated.');}
 catch(error){console.error('Group setdesc failed:',error?.message||error);return reply('WhatsApp rejected the group action. Check group permissions and try again.');}
}};
