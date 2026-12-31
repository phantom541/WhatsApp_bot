import {getGroupAuth, requireActorAdmin} from '../lib/group-tools.js';
export default {name:'hidetag',aliases:['htag','silenttag'],description:'Mention everyone without showing tags',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const text=args.join(' ').trim();
 if(!text)return reply('Usage: '+prefix+'hidetag <message>');
 const ids=auth.participants.map(p=>p.id).filter(Boolean);
 await sock.sendMessage(auth.jid,{text,mentions:ids},{quoted:message});
}};
