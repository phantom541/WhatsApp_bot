import {readFile} from 'node:fs/promises';
import {downloadAudio,cleanupMedia,mediaErrorText,MAX_AUDIO_BYTES} from '../lib/media.js';

export default {
 name:'play',
 aliases:['song','music'],
 description:'Download a song by name or link and send it as WhatsApp audio',
 async execute({args,prefix,reply,sock,message}){
  const query=args.join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'play <song name or link>');
  if(query.length>300)return reply('That search text is too long. Use a shorter song name or a link.');
  const jid=message.key.remoteJid;
  await reply('🎵 Downloading audio. This can take up to a minute...');
  let result;
  try{
   result=await downloadAudio(query);
   const audio=await readFile(result.path);
   if(audio.length>MAX_AUDIO_BYTES)return reply('The audio file is larger than 16 MB. Try a shorter song or a link.');
   return await sock.sendMessage(jid,{audio,mimetype:'audio/mpeg',fileName:'coco-song.mp3'},{quoted:message});
  }catch(error){
   console.error('Play failed:',String(error?.stderr||error?.message||error).slice(0,800));
   return reply('🎵 '+mediaErrorText(error));
  }finally{await cleanupMedia(result?.dir);}
 }
};
