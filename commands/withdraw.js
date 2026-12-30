import {updateDatabase} from '../lib/database.js';
import {transferCurrency} from '../lib/economy.js';
export default {name:'withdraw',description:'Move Berries from your bank into your pouch',async execute({sender,reply,args,prefix}){
 const amount=Number(args[0]);
 if(!Number.isSafeInteger(amount)||amount<=0)return reply('Usage: '+prefix+'withdraw <positive whole amount>.');
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const moved=transferCurrency(p,'bank','coins',amount);
  if(moved.error)return moved;
  return {pouch:p.coins,bank:p.bank};
 });
 return reply(r.error||'🏦 Withdrew '+amount.toLocaleString('en-US')+' Berries.\nPouch: '+r.pouch.toLocaleString('en-US')+'\nBank: '+r.bank.toLocaleString('en-US'));
}};