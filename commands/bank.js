import {readDatabase} from '../lib/database.js';
export default {name:'bank',aliases:['balance','pouch'],description:'View pouch and bank balances',async execute({sender,reply}){
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first.');
 const pouch=Number(p.coins)||0,bank=Number(p.bank)||0;
 return reply('🏦 *RIDER BANK*\\n🪙 Pouch: '+pouch.toLocaleString('en-US')+' Berries\\n🏦 Bank: '+bank.toLocaleString('en-US')+' Berries\\n💰 Total: '+(pouch+bank).toLocaleString('en-US')+' Berries');
}};