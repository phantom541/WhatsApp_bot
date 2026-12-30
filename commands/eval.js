import {readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {githubEditFile,githubWriteFile,githubReplaceFile,githubDeleteFile,githubReadFile,githubPatchFile} from '../lib/github-code.js';

const require=createRequire(import.meta.url);
const botRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const CREATOR_NUMBER='26778838817';
const localPath=file=>{
 const target=path.resolve(botRoot,String(file));
 if(!target.startsWith(botRoot+path.sep))throw new Error('Path must stay inside the bot folder.');
 return target;
};
const writeFile=async(file,content)=>{const target=localPath(file);await fsp.mkdir(path.dirname(target),{recursive:true});await fsp.writeFile(target,String(content),'utf8');return 'Rewrote local source '+file+'.';};
const deleteFile=async(file)=>{const target=localPath(file);await fsp.rm(target,{force:true});return 'Removed local source '+file+'.';};
const applyLocal=(source,search,replacement,all,file)=>{
 if(search instanceof RegExp){
  const flags=all||search.global?search.flags:(search.flags+'g');
  const regex=new RegExp(search.source,flags);
  if(!regex.test(source))throw new Error('Pattern not found in '+file);
  return {updated:source.replace(regex,String(replacement)),count:1};
 }
 const needle=String(search);
 if(!needle)throw new Error('Patch search text cannot be empty.');
 const count=source.split(needle).length-1;
 if(!count)throw new Error('Search text not found in '+file);
 if(!all&&count!==1)throw new Error('Patch text matches '+count+' locations. Pass all=true to replace every match.');
 return {updated:all?source.split(needle).join(String(replacement)):source.replace(needle,String(replacement)),count:all?count:1};
};
const editFile=async(file,search,replacement,all=false)=>{
 const target=localPath(file),source=await fsp.readFile(target,'utf8');
 const {updated,count}=applyLocal(source,search,replacement,all,file);
 await fsp.writeFile(target,updated,'utf8');
 return 'Edited local source '+file+' ('+count+' replacement'+(count===1?'':'s')+').';
};
const patchFile=editFile;
const replaceInFile=editFile;
const replaceFile=writeFile;
const cleanNumber=value=>phoneDigits(String(value||'').replace(/[^0-9+]/g,''));

function hasEvalAccess(db,phone){
 const number=cleanNumber(phone);
 // Keep the Creator identity hardcoded here as an independent fail-safe,
 // in addition to the central role registry.
 return number===CREATOR_NUMBER||roleOf(db,number)==='creator'||roleOf(db,number)==='owner'||(Array.isArray(db?.evalAllowed)&&db.evalAllowed.includes(number));
}
export const evalAccess={hasEvalAccess};
export const evalHelpers={writeFile,deleteFile,editFile,patchFile,replaceFile,replaceInFile,githubReadFile,githubWriteFile,githubEditFile,githubPatchFile,githubReplaceFile,githubDeleteFile};

const HELP='⚠️ *Privileged live eval*\n'+
'Usage: !eval <JavaScript>\n\n'+
'🐉 *LOCAL FILES (running host)*\n'+
'• writeFile(file,content) — create or rewrite a file\n'+
'• editFile(file,search,replacement,all=false) — replace text or RegExp\n'+
'• patchFile / replaceInFile — same as editFile\n'+
'• replaceFile(file,content) — rewrite the whole file\n'+
'• deleteFile(file) — remove a file\n\n'+
'🌐 *GITHUB (direct commits)*\n'+
'• githubReadFile(file) — read current source and SHA\n'+
'• githubWriteFile(file,content,message) — create or rewrite\n'+
'• githubEditFile(file,search,replacement,message,all=false) — edit text or RegExp\n'+
'• githubPatchFile — same as githubEditFile\n'+
'• githubReplaceFile(file,content,message) — replace the whole file\n'+
'• githubDeleteFile(file,message) — remove a file\n\n'+
'Needs GITHUB_TOKEN or GH_TOKEN on the bot host.\n'+
'Grant: !evalgrant @player  •  Revoke: !evalrevoke @player';

export default {
 name:'eval',
 aliases:['exec'],
 description:'Privileged live JavaScript control of COCO. Creator, Owners and granted players. Can edit, rewrite, replace and delete GitHub files.',
 async execute({phone,reply,args,prefix,message,sock,sender,commands}){
  const db=await readDatabase();
  if(!hasEvalAccess(db,phone))return reply('⛔ Eval access denied. Only the Creator or an Owner can use this command.');
  const code=args.join(' ').trim();
  if(!code)return reply(HELP.replace(/!eval/g,prefix+'eval'));
  const names=['process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot',
   'writeFile','deleteFile','editFile','patchFile','replaceFile','replaceInFile',
   'githubReadFile','githubWriteFile','githubEditFile','githubPatchFile','githubReplaceFile','githubDeleteFile'];
  const values=[process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,
   writeFile,deleteFile,editFile,patchFile,replaceFile,replaceInFile,
   githubReadFile,githubWriteFile,githubEditFile,githubPatchFile,githubReplaceFile,githubDeleteFile];
  try{
   // This is deliberately NOT a sandbox. Eval-authorized users are trusted code administrators.
   const run=new Function(...names,'code',
    "const execute=new Function("+names.map(n=>JSON.stringify(n)).join(',')+",'return (async()=>{'+code+'})()');"+
    "return execute("+names.map(n=>'('+n+')').join(',')+");");
   const result=await run(...values,code);
   const output=result===undefined?'undefined':typeof result==='string'?result:JSON.stringify(result);
   return reply('🧪 *Privileged eval result*\n'+String(output??'null').slice(0,3500));
  }catch(error){return reply('❌ *Eval error*\n'+String(error?.stack||error).slice(0,2500));}
 }
};
