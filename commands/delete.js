import {getGroupAuth, requireBotAdmin, quotedContext} from '../lib/group-tools.js';
import {deleteGroupMessage} from '../lib/group-moderation.js';
export default {name:'delete',aliases:['del','deletemsg'],description:'Delete the message you replied to',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const ctx=quotedContext(message);
 if(!ctx.stanzaId)return reply('Reply to the message you want to delete.');
 const deleted=await deleteGroupMessage(sock,auth.jid,{remoteJid:auth.jid,fromMe:false,id:ctx.stanzaId,participant:ctx.participant||undefined});
 return reply(deleted?'🗑️ Message deleted.':'Could not delete that message.');
}};
