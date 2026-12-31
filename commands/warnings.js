import {getGroupAuth, targetMember, jidDigits} from '../lib/group-tools.js';
import {readDatabase} from '../lib/database.js';
export default {name:'warnings',aliases:['warns','mywarnings'],description:'Show warnings for a member',async execute({sock,message,reply,args}){
 const auth=await getGroupAuth(sock,message);
 if(auth.error)return reply(auth.error);
 const member=targetMember(message,args,auth.participants);
 if(!member)return reply('Mention or reply to a member to see their warnings.');
 const entry=(await readDatabase()).groupTools?.[auth.jid]?.warns?.[member.id];
 if(!entry||!entry.count)return reply('✅ '+jidDigits(member.id)+' has no warnings.');
 const lines=(entry.reasons||[]).slice(-5).map(reason=>'• '+reason);
 return reply('⚠️ *'+jidDigits(member.id)+'* has '+entry.count+'/3 warnings.'+(lines.length?'\n'+lines.join('\n'):''));
}};
