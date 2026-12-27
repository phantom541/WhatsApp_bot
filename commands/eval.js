import {readDatabase,updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
import {logStaff} from '../lib/admin.js';
import vm from 'node:vm';

const cleanNumber=value=>phoneDigits(String(value||'').replace(/[^0-9+]/g,''));
function isCreator(db,phone){return roleOf(db,phone)==='creator';}
function hasEvalAccess(db,phone){
 const number=cleanNumber(phone);
 return isCreator(db,number)||Array.isArray(db.evalAllowed)&&db.evalAllowed.includes(number);
}
export const evalAccess={hasEvalAccess};

export default {
 name:'eval',
 aliases:['exec'],
 description:'Run JavaScript in COCO runtime. Creator or explicitly authorized eval users only.',
 async execute({phone,reply,args,prefix,message}){
  if(message?.key?.remoteJid?.endsWith('@g.us'))return reply('🔒 Eval is only available in a private chat with COCO.');
  const code=args.join(' ').trim();
  if(!code)return reply('Usage: '+prefix+'eval <JavaScript code>\nGrant: '+prefix+'evalgrant @player\nRevoke: '+prefix+'evalrevoke @player');
  const db=await readDatabase();
  if(!hasEvalAccess(db,phone))return reply('⛔ Eval access denied. Only the Creator or a player explicitly granted access can use this command.');
  try{
   const context=vm.createContext({console,Math,Date,JSON,Promise,Buffer,process,globalThis:undefined});
   const script=new vm.Script('(async()=>{'+code+'})()', {filename:'coco-eval'});
   const result=await script.runInContext(context,{timeout:5000});
   const output=result===undefined?'undefined':typeof result==='string'?result:JSON.stringify(result);
   return reply('🧪 *Eval result*\n'+String(output??'null').slice(0,3500));
  }catch(error){return reply('❌ *Eval error*\n'+String(error?.stack||error).slice(0,2500));}
 }
};
