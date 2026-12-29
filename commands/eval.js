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
const editFile=async(file,search,replacement)=>{const target=path.resolve(botRoot,String(file));const source=await fsp.readFile(target,'utf8');if(!source.includes(String(search)))throw new Error('Search text not found in '+file);await fsp.writeFile(target,source.replace(String(search),String(replacement)),'utf8');return 'Edited '+file;};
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
  if(!code)return reply('⚠️ *Privileged live eval*\nUsage: '+prefix+'eval <JavaScript>\nFull process and filesystem access. Helpers: writeFile(file,content), editFile(file,search,replacement). Paths resolve from bot root. Changes persist on disk; restart/reload may be needed for loaded modules.\nGrant: '+prefix+'evalgrant @player\nRevoke: '+prefix+'evalrevoke @player');
  try{
   // This is deliberately NOT a sandbox. Eval-authorized users are trusted code administrators.
   // Expose the actual Node process, filesystem, module loader and command registry.
   const run=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','writeFile','editFile','code',
    "const execute=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','writeFile','editFile','return (async()=>{'+code+'})()');"+
    "return execute(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,writeFile,editFile);");
   const result=await run(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,writeFile,editFile,code);
   const output=result===undefined?'undefined':typeof result==='string'?result:JSON.stringify(result);
   return reply('🧪 *Privileged eval result*\n'+String(output??'null').slice(0,3500));
  }catch(error){return reply('❌ *Eval error*\n'+String(error?.stack||error).slice(0,2500));}
 }
};
