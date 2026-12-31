import {getGroupAuth, isGroupAdmin, isGroupOwner, memberName, jidDigits} from '../lib/group-tools.js';
export default {name:'admins',aliases:['adminlist','groupadmins'],description:'List the group admins',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(auth.error)return reply(auth.error);
 const admins=auth.participants.filter(isGroupAdmin);
 if(!admins.length)return reply('This group has no admins listed.');
 const lines=admins.map((p,index)=>(index+1)+'. '+memberName(p)+' +'+jidDigits(p.id)+(isGroupOwner(p)?' 👑':''));
 return reply('🛡️ *GROUP ADMINS ('+admins.length+')*\n'+lines.join('\n'));
}};
