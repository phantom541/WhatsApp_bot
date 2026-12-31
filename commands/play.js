import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {downloadAudio,fetchAudioMeta,cleanupMedia,mediaErrorText,MAX_AUDIO_BYTES} from '../lib/media.js';

const THUMB_LIMIT=4*1024*1024;

function fileNameFor(title){
 const clean=String(title||'COCO song').replace(/[\\/:*?"<>|\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'COCO song';
 return clean+'.mp3';
}

async function fetchThumbnail(url){
 if(!url)return null;
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(10000)});
  if(!response.ok)return null;
  const raw=Buffer.from(await response.arrayBuffer());
  if(raw.length>THUMB_LIMIT)return null;
  return await sharp(raw).resize(200,200,{fit:'cover'}).jpeg({quality:70}).toBuffer();
 }catch{return null;}
}

export default {
 name:'play',
 aliases:['song','music'],
 description:'Download a song by name or link and send it as an mp3 with title and thumbnail',
 async execute({args,prefix,reply,sock,message}){
  const query=args.join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'play <song name or link>');
  if(query.length>300)return reply('That search text is too long. Use a shorter song name or a link.');
  const jid=message.key.remoteJid;
  await reply('🎵 Downloading audio. This can take up to a minute...');
  let result;
  try{
   const [download,meta]=await Promise.all([downloadAudio(query),fetchAudioMeta(query)]);
   result=download;
   const audio=await readFile(result.path);
   if(audio.length>MAX_AUDIO_BYTES)return reply('The audio file is larger than 16 MB. Try a shorter song or a link.');
   const title=meta.title||query;
   const jpegThumbnail=await fetchThumbnail(meta.thumbnail);
   const payload={document:audio,mimetype:'audio/mpeg',fileName:fileNameFor(title),caption:'🎵 '+title};
   if(jpegThumbnail)payload.jpegThumbnail=jpegThumbnail;
   return await sock.sendMessage(jid,payload,{quoted:message});
  }catch(error){
   console.error('Play failed:',String(error?.stderr||error?.message||error).slice(0,800));
   return reply('🎵 '+mediaErrorText(error));
  }finally{await cleanupMedia(result?.dir);}
 }
};
