import {getGroupAuth, isGroupOwner, isGroupAdmin, memberName, jidDigits} from '../lib/group-tools.js';
export default {name:'owner',aliases:['groupowner','groupcreator'],description:'Show the group owner',async execute({sock,message,reply}){
 const auth=await getGroupAuth(sock,message);
 if(auth.error)return reply(auth.error);
 const owner=auth.participants.find(isGroupOwner)||auth.participants.find(isGroupAdmin);
 if(!owner)return reply('This group has no owner listed.');
 return reply('👑 *GROUP OWNER*\n'+memberName(owner)+'  (+'+jidDigits(owner.id)+')');
}};
