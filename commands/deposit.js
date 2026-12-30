import {updateDatabase} from '../lib/database.js';
import {transferCurrency} from '../lib/economy.js';
export default {name:'deposit',description:'Move Berries from your pouch into your bank',async execute({sender,reply,args,prefix}){
 const amount=Number(args[0]);
 if(!Number.isSafeInteger(amount)||amount<=0)return reply('Usage: '+prefix+'deposit <positive whole amount>.');
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const moved=transferCurrency(p,'coins','bank',amount);
  if(moved.error)return moved;
  return {pouch:p.coins,bank:p.bank};
 });
 return reply(r.error||'🏦 Deposited '+amount.toLocaleString('en-US')+' Berries.\nPouch: '+r.pouch.toLocaleString('en-US')+'\nBank: '+r.bank.toLocaleString('en-US'));
}};