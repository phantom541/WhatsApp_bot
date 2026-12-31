// Media downloading through yt-dlp and ffmpeg. Both tools must exist on the bot host.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readdir,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join} from 'node:path';

const run=promisify(execFile);
const YTDLP=process.env.YTDLP_PATH||'yt-dlp';
const FFMPEG=process.env.FFMPEG_PATH||'ffmpeg';
// Optional path to a cookies.txt file. Some platforms block cloud hosts without cookies.
const COOKIES=process.env.YTDLP_COOKIES||'';
const TIMEOUT=180000;
export const MAX_AUDIO_BYTES=16*1024*1024;
export const MAX_VIDEO_BYTES=64*1024*1024;

// Only accept http(s) links. The link is passed to yt-dlp as one argument, never through a shell.
export function isMediaUrl(text){try{const url=new URL(String(text||'').trim());return url.protocol==='http:'||url.protocol==='https:'}catch{return false}}

export function mediaErrorText(error){
 const text=String(error?.stderr||'')+' '+String(error?.message||'');
 if(error?.code==='ENOENT')return 'Media tools are missing on the bot host. Install yt-dlp and ffmpeg.';
 if(error?.killed||error?.signal==='SIGTERM')return 'The download took too long and was stopped. Try again.';
 if(/larger than max-filesize|File is larger than/i.test(text))return 'The file is too large to send on WhatsApp.';
 if(/Unsupported URL/i.test(text))return 'That link is not supported.';
 if(/Sign in to confirm|login required|cookies|bot/i.test(text))return 'The platform blocked this download. Try another link.';
 return 'Could not download that media. Check the link and try again.';
}

function tool(binary,args){
 return run(binary,args,{timeout:TIMEOUT,maxBuffer:4*1024*1024,windowsHide:true});
}
async function outputFile(dir,preferred){
 const files=await readdir(dir);
 const file=files.find(name=>preferred&&name.toLowerCase().endsWith(preferred))||files.find(name=>!name.endsWith('.part'));
 if(!file)throw new Error('No output file was created.');
 return join(dir,file);
}
async function limitSize(path,max){
 const info=await stat(path);
 if(info.size>max)throw Object.assign(new Error('File is larger than max-filesize.'),{code:'TOO_LARGE'});
 return info.size;
}
export async function cleanupMedia(dir){if(dir)await rm(dir,{recursive:true,force:true}).catch(()=>{});}

// Read the title and thumbnail URL without downloading the media. Never throws.
export async function fetchAudioMeta(query){
 const input=String(query||'').trim();
 if(!input)return {title:'',thumbnail:''};
 const target=isMediaUrl(input)?input:'ytsearch1:'+input;
 try{
  const {stdout}=await tool(YTDLP,[
   '--no-playlist','--no-warnings','--skip-download',
   '--print','%(title)s','--print','%(thumbnail)s',
   ...(COOKIES?['--cookies',COOKIES]:[]),
   '--',target
  ]);
  const [title='',thumbnail='']=String(stdout||'').split(/\r?\n/).map(line=>line.trim());
  return {title,thumbnail};
 }catch{return {title:'',thumbnail:''};}
}

export async function downloadAudio(query){
 const input=String(query||'').trim();
 const dir=await mkdtemp(join(tmpdir(),'coco-audio-'));
 try{
  const target=isMediaUrl(input)?input:'ytsearch1:'+input;
  await tool(YTDLP,[
   '--no-playlist','--no-warnings',
   '-x','--audio-format','mp3','--audio-quality','5',
   '--max-filesize','16M',
   ...(COOKIES?['--cookies',COOKIES]:[]),
   '--ffmpeg-location',FFMPEG,
   '-o',join(dir,'audio.%(ext)s'),
   '--',target
  ]);
  const path=await outputFile(dir,'.mp3');
  await limitSize(path,MAX_AUDIO_BYTES);
  return {dir,path};
 }catch(error){await cleanupMedia(dir);throw error;}
}

export async function downloadVideo(link,maxHeight=720){
 const input=String(link||'').trim();
 if(!isMediaUrl(input))throw Object.assign(new Error('Unsupported URL. Use an http(s) link.'),{code:'BAD_URL'});
 const height=Math.max(144,Math.min(1080,Number(maxHeight)||720));
 const dir=await mkdtemp(join(tmpdir(),'coco-video-'));
 try{
  await tool(YTDLP,[
   '--no-playlist','--no-warnings',
   '-f','bestvideo[height<='+height+'][ext=mp4]+bestaudio[ext=m4a]/best[height<='+height+'][ext=mp4]/best[height<='+height+']/best',
   '--merge-output-format','mp4',
   '--max-filesize','64M',
   ...(COOKIES?['--cookies',COOKIES]:[]),
   '--ffmpeg-location',FFMPEG,
   '-o',join(dir,'video.%(ext)s'),
   '--',input
  ]);
  const path=await outputFile(dir,'.mp4');
  await limitSize(path,MAX_VIDEO_BYTES);
  const ext=extname(path).toLowerCase();
  const mimetype=ext==='.webm'?'video/webm':ext==='.mkv'?'video/x-matroska':'video/mp4';
  return {dir,path,mimetype};
 }catch(error){await cleanupMedia(dir);throw error;}
}
