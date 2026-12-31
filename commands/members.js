import {getGroupAuth, memberName, jidDigits} from '../lib/group-tools.js';
export default {name:'members',aliases:['memberlist','groupmembers'],description:'Show the group member count and list',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(auth.error)return reply(auth.error);
 const list=auth.participants;
 const limit=Math.min(list.length,60);
 const lines=list.slice(0,limit).map((p,index)=>(index+1)+'. '+memberName(p)+' +'+jidDigits(p.id));
 const more=list.length>limit?'\n... and '+(list.length-limit)+' more': '';
 return reply('👥 *GROUP MEMBERS ('+list.length+')*\n'+lines.join('\n')+more);
}};
