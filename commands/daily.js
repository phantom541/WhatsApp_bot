import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
export default {name:'daily',requiresStarter:true,description:'Claim daily Berries',async execute({sender,phone,reply}){
 const r=await updateDatabase(db=>{
 const p=db.players[sender],today=new Date().toISOString().slice(0,10);
 if(p.lastDaily===today)return {error:'Already claimed today.'};
 const Berries={player:50,officer:55,mod:65,owner:80,creator:100}[roleOf(db,phone)];
 p.coins=(p.coins||0)+Berries;p.lastDaily=today;return {coins:Berries};
 });
 return reply(r.error||'🎁 Daily Berries: +'+r.coins);
}};