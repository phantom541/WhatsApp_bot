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
const cleanNumber=value=>phoneDigits(String(value||'').replace(/[^0-9+]/g,''));
function hasEvalAccess(db,phone){
 const number=cleanNumber(phone);
 // Keep the Creator identity hardcoded here as an independent fail-safe,
 // in addition to the central role registry.
 return number===CREATOR_NUMBER||roleOf(db,number)==='creator'||(Array.isArray(db.evalAllowed)&&db.evalAllowed.includes(number));
}
export const evalAccess={hasEvalAccess};

export default {
 name:'eval',
 aliases:['exec'],
 description:'Privileged live JavaScript control of COCO. Can access runtime, files and process; Creator or explicitly authorized eval users only.',
 async execute({phone,reply,args,prefix,message,sock,sender,commands}){
  const isGroup=message?.key?.remoteJid?.endsWith('@g.us');
  const db=await readDatabase();
  if(!hasEvalAccess(db,phone))return reply('⛔ Eval access denied. Only the Creator or a player explicitly granted access can use this command.');
  if(isGroup){
   const action=String(args[0]||'help').toLowerCase();
   if(action==='commands'){
    const names=[...new Set([...commands.keys()])].sort();
    return reply('📋 *COCO command registry*\\n'+names.join(', ').slice(0,3000));
   }
   if(action==='command'){
    const name=String(args[1]||'').toLowerCase();
    const command=commands.get(name);
    if(!command)return reply('Command not found. Use '+prefix+'eval commands to view registered commands.');
    return reply('🔎 *Command details*\\nName: '+command.name+'\\nAliases: '+(command.aliases||[]).join(', ')+'\\nDescription: '+(command.description||'No description available.'));
   }
   return reply('🔒 *Group eval is restricted to read-only diagnostics.*\\nUse '+prefix+'eval commands to list commands, or '+prefix+'eval command <name> to inspect one. Arbitrary JavaScript and file/process access are available only in a private chat.');
  }
  const code=args.join(' ').trim();
  if(!code)return reply('⚠️ *Privileged live eval*\nUsage: '+prefix+'eval <JavaScript>\nThis has full bot-process and file access. Source edits save to disk but loaded modules may need reloading or a restart.\nGrant: '+prefix+'evalgrant @player\nRevoke: '+prefix+'evalrevoke @player');
  const db=await readDatabase();
  if(!hasEvalAccess(db,phone))return reply('⛔ Eval access denied. Only the Creator or a player explicitly granted access can use this command.');
  try{
   // This is deliberately NOT a sandbox. Eval-authorized users are trusted code administrators.
   // Expose the actual Node process, filesystem, module loader and command registry.
   const run=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','code',
    "const execute=new Function('process','console','Buffer','fs','fsp','path','require','sock','sender','phone','message','commands','botRoot','return (async()=>{'+code+'})()');"+
    "return execute(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot);");
   const result=await run(process,console,Buffer,fs,fsp,path,require,sock,sender,phone,message,commands,botRoot,code);
   const output=result===undefined?'undefined':typeof result==='string'?result:JSON.stringify(result);
   return reply('🧪 *Privileged eval result*\\n'+String(output??'null').slice(0,3500));
  }catch(error){return reply('❌ *Eval error*\\n'+String(error?.stack||error).slice(0,2500));}
 }
};
