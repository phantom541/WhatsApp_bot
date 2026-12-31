import {getGroupAuth, requireBotAdmin, quotedContext} from '../lib/group-tools.js';
export default {name:'setpp',aliases:['setgroupicon','grouppic'],description:'Set the group picture from a replied image',async execute({sock,message,reply,prefix}){
 const auth=await getGroupAuth(sock,message);
 if(!requireBotAdmin(auth,reply))return;
 const ctx=quotedContext(message);
 const quoted=ctx.quotedMessage;
 const image=quoted?.imageMessage||quoted?.ephemeralMessage?.message?.imageMessage||quoted?.viewOnceMessage?.message?.imageMessage;
 if(!image||!ctx.stanzaId)return reply('Reply to an image with '+prefix+'setpp.');
 try{
  const {downloadMediaMessage}=await import('@whiskeysockets/baileys');
  const buffer=await downloadMediaMessage({key:{remoteJid:auth.jid,id:ctx.stanzaId,participant:ctx.participant},message:quoted},'buffer',{});
  await sock.updateProfilePicture(auth.jid,buffer);
  return reply('✅ Group picture updated.');
 }catch(error){console.error('Group setpp failed:',error?.message||error);return reply('Could not set the group picture. Try a smaller image.');}
}};
