import {getGroupAuth, requireActorAdmin, jidDigits} from '../lib/group-tools.js';
export default {name:'tagall',aliases:['everyone','mentionall'],description:'Mention everyone in the group',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const note=args.join(' ').trim()||'Attention everyone!';
 const ids=auth.participants.map(p=>p.id).filter(Boolean);
 await sock.sendMessage(auth.jid,{text:'📢 *'+note+'*\n\n'+ids.map(id=>'@'+jidDigits(id)).join(' '),mentions:ids},{quoted:message});
}};
