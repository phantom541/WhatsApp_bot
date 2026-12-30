import {readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const botRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const CREATOR_NUMBER='26778838817';
const writeFile=async(file,content)=>fsp.writeFile(path.resolve(botRoot,String(file)),String(content),'utf8');
const githubWriteFile=async(file,content,message='Update file via COCO eval')=>{
 const token=process.env.GITHUB_TOKEN||process.env.GH_TOKEN;
 if(!token)throw new Error('Set GITHUB_TOKEN or GH_TOKEN in the bot host environment to enable GitHub writes.');
 const repo=process.env.GITHUB_REPOSITORY||'phantom541/WhatsApp_bot';
 const branch=process.env.GITHUB_BRANCH||'main';
 const relative=String(file).replace(/^\/+/, '');
 if(!relative||relative.split('/').includes('..')||relative.startsWith('.git/'))throw new Error('Invalid repository path.');
 const api='https://api.github.com/repos/'+repo+'/contents/'+relative.split('/').map(encodeURIComponent).join('/');
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const current=await fetch(api+'?ref='+encodeURIComponent(branch),{headers});
 let sha;
 if(current.status===200)sha=(await current.json()).sha;
 else if(current.status!==404)throw new Error('GitHub lookup failed ('+current.status+'): '+(await current.text()).slice(0,500));
 const body={message:String(message).slice(0,120),content:Buffer.from(String(content),'utf8').toString('base64'),branch};
 if(sha)body.sha=sha;
 const response=await fetch(api,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw new Error('GitHub write failed ('+response.status+'): '+(await response.text()).slice(0,800));
 const result=await response.json();
 return 'Committed to GitHub '+repo+'/'+relative+' on '+branch+' (commit '+result.commit.sha.slice(0,7)+').';
};
const editFile=async(file,search,replacement)=>{const target=path.resolve(botRoot,String(file));const source=await fsp.readFile(target,'utf8');if(!source.includes(String(search)))throw new Error('Search text not found in '+file);await fsp.writeFile(target,source.replace(String(search),String(replacement)),'utf8');return 'Edited '+file;};
const patchFile=async(file,search,replacement,all=false)=>{const target=path.resolve(botRoot,String(file));const source=await fsp.readFile(target,'utf8');const needle=String(search);if(!needle)throw new Error('Patch search text cannot be empty.');const count=source.split(needle).length-1;if(!count)throw new Error('Patch search text not found in '+file);if(!all&&count!==1)throw new Error('Patch text matches '+count+' locations. Pass all=true to replace every match.');const updated=all?source.split(needle).join(String(replacement)):source.replace(needle,String(replacement));await fsp.writeFile(target,updated,'utf8');return 'Patched local source '+file+' ('+(all?count:1)+' replacement'+(count===1?'':'s')+').';};
const githubPatchFile=async(file,search,replacement,message='Patch source via COCO eval',all=false)=>{const token=process.env.GITHUB_TOKEN||process.env.GH_TOKEN;if(!token)throw new Error('Set GITHUB_TOKEN or GH_TOKEN in the bot host environment to enable GitHub writes.');const repo=process.env.GITHUB_REPOSITORY||'phantom541/WhatsApp_bot',branch=process.env.GITHUB_BRANCH||'main';let relative=String(file);while(relative.startsWith('/'))relative=relative.slice(1);if(!relative||relative.split('/').includes('..')||relative.startsWith('.git/'))throw new Error('Invalid repository path.');const api='https://api.github.com/repos/'+repo+'/contents/'+relative.split('/').map(encodeURIComponent).join('/'),headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};const current=await fetch(api+'?ref='+encodeURIComponent(branch),{headers});if(!current.ok)throw new Error('GitHub source read failed ('+current.status+'): '+(await current.text()).slice(0,500));const data=await current.json(),source=Buffer.from(data.content.split(String.fromCharCode(10)).join(''),'base64').toString('utf8'),needle=String(search);if(!needle)throw new Error('Patch search text cannot be empty.');const count=source.split(needle).length-1;if(!count)throw new Error('Patch search text not found in GitHub file '+relative);if(!all&&count!==1)throw new Error('Patch text matches '+count+' locations. Pass all=true to replace every match.');const updated=all?source.split(needle).join(String(replacement)):source.replace(needle,String(replacement));const body={message:String(message).slice(0,120),content:Buffer.from(updated,'utf8').toString('base64'),branch,sha:data.sha};const response=await fetch(api,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw new Error('GitHub patch commit failed ('+response.status+'): '+(await response.text()).slice(0,800));const result=await response.json();return 'Patched and committed '+repo+'/'+relative+' on '+branch+' (commit '+result.commit.sha.slice(0,7)+', '+(all?count:1)+' replacement'+((all?count:1)===1?'':'s')+').';};
const cleanNumber=value=>phoneDigits(String(value||'').replace(/[^0-9+]/g,''));
function hasEvalAccess(db,phone){
 const number=cleanNumber(phone);
 // Keep the Creator identity hardcoded here as an independent fail-safe,
 // in addition to the central role registry.
 return number===CREATOR_NUMBER||roleOf(db,number)==='creator'||roleOf(db,number)==='owner';
}
export const evalAccess={hasEvalAccess};

export default {
 name:'eval',
 aliases:['exec'],
 description:'Privileged live JavaScript control of COCO in private chats and groups. Creator and Owners only.',
 async execute({phone,reply,args,prefix,message,sock,sender,commands}){
  const isGroup=message?.key?.remoteJid?.endsWith('@g.us');
  const db=await readDatabase();
  if(!hasEvalAccess(db,phone))return reply('⛔ Eval access denied. Only the Creator or a player explicitly granted access can use this command.');
  const code=args.join(' ').trim();
  if(!code)return reply('⚠️ *Privileged live eval*\nUsage: '+prefix+'eval <JavaScript>\nFull process and filesystem access. Helpers: writeFile(file,content) writes to the running host; editFile(file,search,replacement) replaces one exact match locally; patchFile(file,search,replacement,all=false) patches local source with match-count checks; githubWriteFile(file,content,message) commits a full file to GitHub; githubPatchFile(file,search,replacement,message,all=false) reads current GitHub source, patches exact text, and commits directly to the configured branch using GITHUB_TOKEN or GH_TOKEN. Changes persist on disk; restart/reload may be needed for loaded modules.\nGrant: '+prefix+'evalgrant @player\nRevoke: '+prefix+'evalrevoke @player');
  try{
   // This is deliberately NOT a sandbox. Eval-authorized users are trusted code administrators.
   // Expose the actual Node process, filesystem, module loader and command registry.
   const run=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','writeFile','editFile','patchFile','githubWriteFile','githubPatchFile','code',
    "const execute=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','writeFile','editFile','patchFile','githubWriteFile','githubPatchFile','return (async()=>{'+code+'})()');"+
    "return execute(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,writeFile,editFile,patchFile,githubWriteFile,githubPatchFile);");
   const result=await run(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,writeFile,editFile,patchFile,githubWriteFile,githubPatchFile,code);
   const output=result===undefined?'undefined':typeof result==='string'?result:JSON.stringify(result);
   return reply('🧪 *Privileged eval result*\n'+String(output??'null').slice(0,3500));
  }catch(error){return reply('❌ *Eval error*\n'+String(error?.stack||error).slice(0,2500));}
 }
};
