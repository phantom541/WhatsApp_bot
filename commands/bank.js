import {readDatabase} from '../lib/database.js';
export default {name:'bank',aliases:['balance'],description:'View pouch and bank balances',async execute({sender,reply}){
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first.');
 return reply('🏦 *RIDER BANK*\nPouch: '+(Number(p.coins)||0).toLocaleString('en-US')+' Berries\nBank: '+(Number(p.bank)||0).toLocaleString('en-US')+' Berries\nTotal: '+((Number(p.coins)||0)+(Number(p.bank)||0)).toLocaleString('en-US')+' Berries');
}};