import {updateDatabase} from '../lib/database.js';
export default {name:'deposit',description:'Move Berries from your pouch into your bank',async execute({sender,reply,args,prefix}){
 const amount=Number(args[0]);
 if(!Number.isSafeInteger(amount)||amount<=0)return reply('Usage: '+prefix+'deposit <positive whole amount>.');
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const pouch=Math.max(0,Number(p.coins)||0),bank=Math.max(0,Number(p.bank)||0);
  if(amount>pouch)return {error:'Insufficient pouch balance. Pouch: '+pouch.toLocaleString('en-US')+'.'};
  p.coins=pouch-amount;p.bank=bank+amount;
  return {pouch:p.coins,bank:p.bank};
 });
 return reply(r.error||'🏦 Deposited '+amount.toLocaleString('en-US')+' Berries.\nPouch: '+r.pouch.toLocaleString('en-US')+'\nBank: '+r.bank.toLocaleString('en-US'));
}};