import {getGroupAuth, requireActorAdmin, targetMember, isGroupAdmin, jidDigits, groupConfig} from '../lib/group-tools.js';
import {readDatabase, updateDatabase} from '../lib/database.js';
export default {name:'warn',aliases:['warning','warnmember'],description:'Warn a group member. Three warnings remove the member',async execute({sock,message,reply,args,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireActorAdmin(auth,reply))return;
 const member=targetMember(message,args,auth.participants);
 if(!member)return reply('Usage: '+prefix+'warn @member [reason]');
 if(jidDigits(member.id)===jidDigits(auth.bot?.id))return reply('I cannot warn myself.');
 if(isGroupAdmin(member))return reply('Group admins cannot be warned.');
 const ctx=message.message?.extendedTextMessage?.contextInfo||{};
 const mentioned=(ctx.mentionedJid||[]).length>0;
 const reason=args.slice(mentioned?1:0).join(' ').trim()||'No reason given';
 const before=(await readDatabase()).groupTools?.[auth.jid]?.warns?.[member.id]?.count||0;
 const count=before+1;
 await updateDatabase(db=>{
  const config=groupConfig(db,auth.jid);
  const entry=config.warns[member.id]||{count:0,reasons:[]};
  entry.count=count;entry.reasons.push(reason);
  if(entry.reasons.length>10)entry.reasons.splice(0,entry.reasons.length-10);
  config.warns[member.id]=entry;
 });
 if(count>=3){
  await updateDatabase(db=>{const config=db.groupTools?.[auth.jid];if(config?.warns?.[member.id])config.warns[member.id]={count:0,reasons:[]};});
  if(isGroupAdmin(auth.bot)){
   try{
    await sock.groupParticipantsUpdate(auth.jid,[member.id],'remove');
    return reply('⚠️ '+jidDigits(member.id)+' reached 3 warnings and was removed from the group.');
   }catch(error){console.error('Group warn kick failed:',error?.message||error);}
  }
  return reply('⚠️ '+jidDigits(member.id)+' reached 3 warnings. Make the bot a group admin to remove warned members.');
 }
 return reply('⚠️ '+jidDigits(member.id)+' has '+count+'/3 warnings.\nReason: '+reason);
}};
