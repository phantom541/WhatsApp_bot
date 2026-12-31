import {getGroupAuth, requireActorAdmin, setGroupFlag, groupConfig} from '../lib/group-tools.js';
import {readDatabase, updateDatabase} from '../lib/database.js';
export default {name:'goodbye',aliases:['goodbyemsg','farewell'],description:'Turn goodbye messages on or off',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const mode=String(args[0]||'').toLowerCase();
 if(!['on','off'].includes(mode)){
  const current=(await readDatabase()).groupTools?.[auth.jid]?.goodbye===true;
  return reply('Goodbye messages are '+(current?'ON':'OFF')+'. Use '+prefix+'goodbye on|off.');
 }
 await updateDatabase(db=>{setGroupFlag(db,auth.jid,'goodbye',mode==='on');groupConfig(db,auth.jid);});
 return reply(mode==='on'?'👋 Goodbye messages are ON.':'👋 Goodbye messages are OFF.');
}};
