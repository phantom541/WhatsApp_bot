import {getGroupAuth, quotedContext, jidDigits} from '../lib/group-tools.js';
export default {name:'ship',aliases:['lovemeter','shipname'],description:'Show a fun love score for two members',async execute({sock,message,reply,args,prefix}){
 const jid=message?.key?.remoteJid;
 if(!jid?.endsWith('@g.us'))return reply('This command only works inside a WhatsApp group.');
 const ctx=quotedContext(message);
 const mentions=ctx.mentionedJid||[];
 const ids=[...new Set([...mentions,ctx.participant,...args.filter(a=>/^\+?\d{8,15}$/.test(a)).map(a=>a.replace(/\D/g,'')+'@s.whatsapp.net')].filter(Boolean))];
 if(ids.length<2)return reply('Usage: '+prefix+'ship @user1 @user2');
 const [a,b]=ids.map(jidDigits);
 const seed=[a,b].sort().join('-');
 let hash=0;
 for(const ch of seed)hash=(hash*31+ch.charCodeAt(0))%100;
 const score=hash;
 const hearts='❤️'.repeat(Math.max(1,Math.round(score/20)))+'🤍'.repeat(Math.max(0,5-Math.round(score/20)));
 const label=score>=80?'A perfect match!':score>=60?'Very strong match!':score>=40?'There is something here.':score>=20?'Could work with effort.':'Better stay friends.';
 return reply('💘 *SHIP METER*\n+'+a+' ❤ +'+b+'\n'+hearts+'  *'+score+'%*\n'+label);
}};
