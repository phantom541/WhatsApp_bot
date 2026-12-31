import {getGroupAuth, requireActorAdmin, setGroupFlag, DEFAULT_WELCOME} from '../lib/group-tools.js';
import {updateDatabase} from '../lib/database.js';
export default {name:'setwelcome',aliases:['setwelcometext','welcomext'],description:'Set the welcome message text. Use {user} and {group}',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const text=args.join(' ').trim();
 if(!text||text.length>1000)return reply('Usage: '+prefix+'setwelcome Welcome {user} to {group}!');
 await updateDatabase(db=>{setGroupFlag(db,auth.jid,'welcomeText',text);});
 return reply('✅ Welcome text saved.\nPreview: '+text.replace(/\{user\}/g,'@member').replace(/\{group\}/g,'this group')+'\nDefault text: '+DEFAULT_WELCOME);
}};
