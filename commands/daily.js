import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {creditCurrency} from '../lib/economy.js';
export default {name:'daily',requiresStarter:true,description:'Claim daily Berries',async execute({sender,phone,reply}){
 const r=await updateDatabase(db=>{
 const p=db.players[sender],today=new Date().toISOString().slice(0,10);
 if(p.lastDaily===today)return {error:'Already claimed today.'};
 const Berries={player:1,officer:1,mod:1,owner:1,creator:1}[roleOf(db,phone)];
 if(!Berries)return {error:'Your role could not be validated. Please contact staff.'};
 const credited=creditCurrency(p,Berries);
 if(credited.error)return credited;
 p.lastDaily=today;return {coins:Berries};
 });
 return reply(r.error||'🎁 Daily Berries: +'+r.coins);
}};