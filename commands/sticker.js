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
 return Boolean(content.documentMessage&&/^image\\//i.test(content.documentMessage.mimetype||''));
}

export default {
 name:'sticker',
 aliases:['stick','makesticker','s'],
 description:'Create a WebP sticker from an image; use --crop for a close crop',
 async execute({sock,message,reply,prefix,args=[]}){
  const inner=unwrap(message?.message);
  const ctx=inner?.extendedTextMessage?.contextInfo||inner?.imageMessage?.contextInfo||inner?.videoMessage?.contextInfo||inner?.documentMessage?.contextInfo||{};
  const quotedRaw=ctx.quotedMessage;
  const quoted=quotedRaw?unwrap(quotedRaw):null;
  const crop=args.some(arg=>String(arg).toLowerCase()==='--crop');
  let target=null;
  if(isImage(quoted)){
   target={key:{remoteJid:message.key.remoteJid,id:ctx.stanzaId,participant:ctx.participant,fromMe:false},message:quotedRaw};
  }else if(isImage(inner)){
   target=message;
  }
  if(!target)return reply('Reply to an image with '+prefix+'s, or send an image with '+prefix+'s as its caption. Add --crop for a close-fitting crop.');
  let webp;
  try{
   const {downloadMediaMessage}=await import('@whiskeysockets/baileys');
   const buffer=await downloadMediaMessage(target,'buffer',{}, {logger,reuploadRequest:sock.updateMediaMessage});
   if(!Buffer.isBuffer(buffer)||!buffer.length)throw new Error('WhatsApp returned empty image data.');
   if(buffer.length>MAX_IMAGE_BYTES)return reply('The image is larger than 16 MB. Try a smaller image.');
   const pipeline=sharp(buffer).rotate().resize(STICKER_SIZE,STICKER_SIZE,{
    fit:crop?'cover':'contain',
    position:'attention',
    background:{r:0,g:0,b:0,alpha:0}
   });
   webp=await pipeline.webp({quality:85,effort:5}).toBuffer();
  }catch(error){
   console.error('Sticker failed:',String(error?.message||error).slice(0,400));
   return reply('Could not make a sticker from that image. Try a JPG, PNG or WEBP image.');
  }
  try{
   // Deliberately send only the sticker. No success caption or accompanying text.
   return await sock.sendMessage(message.key.remoteJid,{sticker:webp},{quoted:message});
  }catch(error){
   console.error('Sticker send failed:',String(error?.message||error).slice(0,400));
   return reply('Could not send the sticker. Try again.');
  }
 }
};
