import {getGroupAuth, requireBotAdmin, setGroupFlag} from '../lib/group-tools.js';
import {updateDatabase} from '../lib/database.js';
export default {name:'antilink',aliases:['nolinks','linkfilter'],description:'Delete links posted by non-admin members',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const mode=String(args[0]||'').toLowerCase();
 if(!['on','off'].includes(mode))return reply('Usage: '+prefix+'antilink on|off');
 await updateDatabase(db=>{setGroupFlag(db,auth.jid,'antilink',mode==='on');});
 return reply(mode==='on'?'🔗 Anti-link is ON. Links from non-admins are deleted.':'🔗 Anti-link is OFF.');
}};
