import {updateDatabase} from '../lib/database.js';
export default {name:'withdraw',description:'Move Berries from your bank into your pouch',async execute({sender,reply,args,prefix}){
 const amount=Number(args[0]);
 if(!Number.isSafeInteger(amount)||amount<=0)return reply('Usage: '+prefix+'withdraw <positive whole amount>.');
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const pouch=Math.max(0,Number(p.coins)||0),bank=Math.max(0,Number(p.bank)||0);
  if(amount>bank)return {error:'Insufficient bank balance. Bank: '+bank.toLocaleString('en-US')+'.'};
  p.bank=bank-amount;p.coins=pouch+amount;
  return {pouch:p.coins,bank:p.bank};
 });
 return reply(r.error||'🏦 Withdrew '+amount.toLocaleString('en-US')+' Berries.\nPouch: '+r.pouch.toLocaleString('en-US')+'\nBank: '+r.bank.toLocaleString('en-US'));
}};