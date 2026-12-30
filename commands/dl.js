import {readFile} from 'node:fs/promises';
import {downloadVideo,cleanupMedia,isMediaUrl,mediaErrorText,MAX_VIDEO_BYTES} from '../lib/media.js';

export default {
 name:'dl',
 aliases:['video','download'],
 description:'Download a video from a link and send it to the chat',
 async execute({args,prefix,reply,sock,message}){
  const link=args[0]?.trim();
  if(!link||!isMediaUrl(link))return reply('Usage: '+prefix+'dl <http(s) video link>');
  const jid=message.key.remoteJid;
  await reply('🎬 Downloading video. This can take up to a minute...');
  let result;
  try{
   result=await downloadVideo(link);
   const video=await readFile(result.path);
   if(video.length>MAX_VIDEO_BYTES)return reply('The video is larger than 64 MB. Try a shorter video.');
   return await sock.sendMessage(jid,{video,mimetype:result.mimetype,caption:'🎬 Downloaded by COCO'},{quoted:message});
  }catch(error){
   console.error('Download failed:',String(error?.stderr||error?.message||error).slice(0,800));
   return reply('🎬 '+mediaErrorText(error));
  }finally{await cleanupMedia(result?.dir);}
 }
};
