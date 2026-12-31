import {getGroupAuth, requireActorAdmin, setGroupFlag, groupConfig} from '../lib/group-tools.js';
import {readDatabase, updateDatabase} from '../lib/database.js';
export default {name:'welcome',aliases:['welcomemsg','welcomegroup'],description:'Turn welcome messages on or off',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const mode=String(args[0]||'').toLowerCase();
 if(!['on','off'].includes(mode)){
  const current=(await readDatabase()).groupTools?.[auth.jid]?.welcome===true;
  return reply('Welcome messages are '+(current?'ON':'OFF')+'. Use '+prefix+'welcome on|off. Set the text with '+prefix+'setwelcome <text>.');
 }
 await updateDatabase(db=>{setGroupFlag(db,auth.jid,'welcome',mode==='on');groupConfig(db,auth.jid);});
 return reply(mode==='on'?'👋 Welcome messages are ON.':'👋 Welcome messages are OFF.');
}};
