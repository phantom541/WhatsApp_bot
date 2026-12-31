import {getGroupAuth, requireBotAdmin, setGroupFlag} from '../lib/group-tools.js';
import {updateDatabase} from '../lib/database.js';
export default {name:'antispam',aliases:['spamfilter','noflood'],description:'Delete rapid repeated messages from non-admin members',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const mode=String(args[0]||'').toLowerCase();
 if(!['on','off'].includes(mode))return reply('Usage: '+prefix+'antispam on|off');
 await updateDatabase(db=>{setGroupFlag(db,auth.jid,'antispam',mode==='on');});
 return reply(mode==='on'?'🚫 Anti-spam is ON. Fast repeated messages from non-admins are deleted.':'🚫 Anti-spam is OFF.');
}};
