import {downloadMediaMessage} from '@whiskeysockets/baileys';
import pino from 'pino';
import {aiStatus,askAi,examineImage,resetAiHistory} from '../lib/ai.js';

const logger=pino({level:'silent'});
const unwrap=message=>{
 let content=message?.message||{};
 for(let i=0;i<6;i++){
  const next=content.ephemeralMessage?.message||content.viewOnceMessage?.message||content.viewOnceMessageV2?.message||content.viewOnceMessageV2Extension?.message||content.documentWithCaptionMessage?.message;
  if(!next)break;
  content=next;
 }
 return content;
};
function quotedTextFrom(message){
 const content=unwrap(message);
 const contexts=[content.extendedTextMessage?.contextInfo,content.imageMessage?.contextInfo,content.videoMessage?.contextInfo].filter(Boolean);
 for(const context of contexts){
  const quoted=unwrap({message:context.quotedMessage});
  const text=quoted.conversation||quoted.extendedTextMessage?.text||quoted.imageMessage?.caption||quoted.videoMessage?.caption||quoted.documentMessage?.caption;
  if(text)return String(text).trim();
 }
 return '';
}
function imageMessageFrom(message){
 const content=unwrap(message);
 if(content.imageMessage)return {message,key:message.key,image:content.imageMessage};
 const contexts=[content.extendedTextMessage?.contextInfo,content.imageMessage?.contextInfo,content.videoMessage?.contextInfo].filter(Boolean);
 for(const context of contexts){
  const quoted=context.quotedMessage;
  const quotedContent=unwrap({message:quoted});
  if(quotedContent.imageMessage){
   return {message:{key:{remoteJid:message.key.remoteJid,id:context.stanzaId,participant:context.participant,fromMe:false},message:quoted},image:quotedContent.imageMessage};
  }
 }
 return null;
}
async function readImage(message,sock){
 const found=imageMessageFrom(message);
 if(!found)return null;
 const mimeType=String(found.image.mimetype||'image/jpeg').split(';')[0].toLowerCase();
 if(!['image/jpeg','image/png','image/webp'].includes(mimeType))throw new Error('Unsupported image format. Send a JPG, PNG or WEBP image.');
 const declared=Number(found.image.fileLength)||0;
 if(declared>8*1024*1024)throw new Error('Image is larger than the 8 MB examination limit.');
 const buffer=await downloadMediaMessage(found.message,'buffer',{},{
  logger,
  reuploadRequest:sock.updateMediaMessage
 });
 if(!Buffer.isBuffer(buffer)||!buffer.length)throw new Error('WhatsApp did not provide readable image data.');
 if(buffer.length>8*1024*1024)throw new Error('Image is larger than the 8 MB examination limit.');
 return {buffer,mimeType};
}
const clip=text=>text.length>6500?text.slice(0,6450)+'\\n\\n_(Answer shortened for WhatsApp.)_':text;
export default {
 name:'ai',
 aliases:['ask','cocoai','examine','describe','askimage','summarise','summary','translate','brainstorm','factcheck','explain','rewrite'],
 description:'Ask COCO AI, examine images, summarise, translate, brainstorm or fact-check.',
 async execute({sender,reply,args,sock,message,invokedName}){
  const jid=message.key.remoteJid,historyKey=jid+':'+sender;
  const called=String(invokedName||'ai').toLowerCase();
  const sub=String(args[0]||'').toLowerCase();
  if(called==='ai'&&sub==='status'){
   const s=aiStatus();
   return reply('🧠 *COCO AI STATUS*\\nGemini: '+(s.gemini?'✅ configured':'❌ missing')+'\\nGemini Vision: '+(s.vision?'✅ ready':'❌ unavailable')+'\\nGroq: '+(s.groq?'✅ configured':'❌ missing')+'\\nTavily: '+(s.tavily?'✅ configured':'❌ missing')+'\\n\\nGemini handles chat and image examination. Groq is the text fallback. Tavily powers web research.');
  }
  if(called==='ai'&&['reset','clear'].includes(sub)){
   resetAiHistory(historyKey);
   return reply('🧠 Your AI conversation context has been cleared.');
  }
  const imageMode=['examine','describe','askimage'].includes(called)||(called==='ai'&&['image','examine','describe'].includes(sub));
  if(imageMode){
   const query=called==='ai'?args.slice(1).join(' ').trim():args.join(' ').trim();
   const prompt=query||'Give a complete visual analysis. Identify the image type, name recognisable subjects, explain the main objective, describe scene relationships, identify memes or references when relevant, infer possible context or purpose, extract visible text, and assess image quality. Clearly separate observations from guesses.';
   await sock.sendMessage(jid,{react:{text:'👁️',key:message.key}});
   try{
    const image=await readImage(message,sock);
    const result=await examineImage({query:prompt,historyKey,image:image?.buffer,mimeType:image?.mimeType||'image/jpeg'});
    return reply(clip('👁️ *COCO IMAGE ANALYSIS* · '+result.provider+'\\n\\n'+result.answer));
   }catch(error){return reply('⚠️ Image examination failed: '+String(error.message||error).slice(0,450));}
  }
  let query=args.join(' ').trim(),search=false;
  if(called==='ai'&&sub==='search'){search=true;query=args.slice(1).join(' ').trim();}
  if(called==='summarise'||called==='summary'||(called==='ai'&&['summarise','summarize','summary'].includes(sub))){
   query=(called==='ai'?args.slice(1):args).join(' ').trim();
   if(!query)query=quotedTextFrom(message);
   if(!query)return reply('Usage: !summarise <text> or reply to a message with !summarise');
   query='Summarise the following text. Keep the key facts, decisions and action points, using clear headings where useful:\\n\\n'+query;
  }else if(called==='translate'||(called==='ai'&&sub==='translate')){
   const parts=called==='ai'?args.slice(1):args;
   const language=parts[0],body=parts.slice(1).join(' ');
   if(!language||!body)return reply('Usage: !translate <language> <text>');
   query='Translate the following text into '+language+'. Preserve its meaning and tone. Return the translation only unless a brief note is necessary:\\n\\n'+body;
  }else if(called==='brainstorm'||(called==='ai'&&sub==='brainstorm')){
   query=(called==='ai'?args.slice(1):args).join(' ').trim();
   if(!query)return reply('Usage: !brainstorm <topic>');
   query='Brainstorm practical, creative ideas for this topic. Group them and briefly explain the strongest options:\\n'+query;
  }else if(called==='explain'||(called==='ai'&&sub==='explain')){
   query=(called==='ai'?args.slice(1):args).join(' ').trim();
   if(!query)return reply('Usage: !explain <topic or question>');
   query='Explain this clearly from first principles. Use a simple example, define important terms, and point out common misunderstandings:\\n'+query;
  }else if(called==='rewrite'||(called==='ai'&&sub==='rewrite')){
   query=(called==='ai'?args.slice(1):args).join(' ').trim();
   if(!query)query=quotedTextFrom(message);
   if(!query)return reply('Usage: !rewrite <text> or reply to a message with !rewrite');
   query='Rewrite this text to improve clarity, grammar and flow while preserving its original meaning and tone. Return the revised text only:\\n\\n'+query;
  }else if(called==='factcheck'||(called==='ai'&&sub==='factcheck')){
   query=(called==='ai'?args.slice(1):args).join(' ').trim();
   if(!query)return reply('Usage: !factcheck <claim>');
   search=true;
   query='Fact-check this claim. State whether it is supported, contradicted, or uncertain. Explain the evidence and cite the source URLs: '+query;
  }else if(called!=='ai'&&called!=='ask'&&called!=='cocoai'){
   return reply('Unknown AI tool. Try !examine, !summarise, !translate, !brainstorm, !explain, !rewrite or !factcheck.');
  }
  if(!query)return reply('🧠 *COCO AI*\\n!ai <question>\\n!ai search <question>\\n!examine [question] (attach/reply to an image)\\n!summarise <text>\\n!translate <language> <text>\\n!brainstorm <topic>\\n!factcheck <claim>\\n!explain <topic>\\n!rewrite <text>\\n!ai status\\n!ai reset');
  await sock.sendMessage(jid,{react:{text:'🧠',key:message.key}});
  try{
   const result=await askAi({query,historyKey,search});
   const prefix='🧠 *COCO AI* · '+result.provider+(result.searched?' + Tavily Search':'')+'\\n\\n';
   return reply(clip(prefix+result.answer));
  }catch(error){return reply('⚠️ AI request failed: '+String(error.message||error).slice(0,500));}
 }
};
