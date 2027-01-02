import sharp from 'sharp';
import pino from 'pino';

const logger=pino({level:'silent'});

const MAX_IMAGE_BYTES=16*1024*1024;
const STICKER_SIZE=512;

function unwrap(content){
 for(let depth=0;depth<6&&content;depth++){
  const next=content.ephemeralMessage?.message||content.viewOnceMessage?.message||content.viewOnceMessageV2?.message||content.viewOnceMessageV2Extension?.message||content.documentWithCaptionMessage?.message;
  if(!next)break;
  content=next;
 }
 return content;
}

function isImage(content){
 if(!content)return false;
 if(content.imageMessage)return true;
 return Boolean(content.documentMessage&&/^image\//i.test(content.documentMessage.mimetype||''));
}

export default {
 name:'sticker',
 aliases:['stick','makesticker'],
 description:'Turn a replied image into a square 512x512 WebP sticker',
 async execute({sock,message,reply,prefix}){
  const inner=unwrap(message?.message);
  const ctx=inner?.extendedTextMessage?.contextInfo||inner?.imageMessage?.contextInfo||inner?.videoMessage?.contextInfo||inner?.documentMessage?.contextInfo||{};
  const quotedRaw=ctx.quotedMessage;
  const quoted=quotedRaw?unwrap(quotedRaw):null;
  let target=null;
  if(isImage(quoted)){
   target={key:{remoteJid:message.key.remoteJid,id:ctx.stanzaId,participant:ctx.participant,fromMe:false},message:quotedRaw};
  }else if(isImage(inner)){
   target=message;
  }
  if(!target)return reply('Reply to an image with '+prefix+'sticker, or send an image with the caption '+prefix+'sticker.');
  let webp;
  try{
   const {downloadMediaMessage}=await import('@whiskeysockets/baileys');
   const buffer=await downloadMediaMessage(target,'buffer',{}, {logger,reuploadRequest:sock.updateMediaMessage});
   if(buffer.length>MAX_IMAGE_BYTES)return reply('The image is larger than 16 MB. Try a smaller image.');
   webp=await sharp(buffer).rotate().resize(STICKER_SIZE,STICKER_SIZE,{fit:'cover'}).webp({quality:80}).toBuffer();
  }catch(error){
   console.error('Sticker failed:',String(error?.message||error).slice(0,400));
   return reply('Could not make a sticker from that image. Try a JPG or PNG image.');
  }
  try{
   return await sock.sendMessage(message.key.remoteJid,{sticker:webp},{quoted:message});
  }catch(error){
   console.error('Sticker send failed:',String(error?.message||error).slice(0,400));
   return reply('Could not send the sticker. Try again.');
  }
 }
};
