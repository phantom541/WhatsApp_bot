import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';

export default {
 name:'resetplayer',
 description:'Creator reset a player game account to fresh registration',
 async execute({phone,reply,args,prefix}){
  const target=phoneDigits(args[0]||'');
  if(target.length<8||target.length>15)return reply('Usage: '+prefix+'resetplayer INTERNATIONAL_NUMBER');
  const result=await updateDatabase(db=>{
   if(roleOf(db,phone)!=='creator')return '⛔ Creator access only.';
   const found=targetPlayer(db,target);
   if(!found)return 'Player not found.';
   const old=found.player;
   const fresh={
    coins:100,
    bank:0,
    level:1,
    xp:0,
    dragons:[],
    inventory:[],
    whatsappName:old.whatsappName||'Player',
    phoneNumber:old.phoneNumber||null,
    playerId:old.playerId,
    createdAt:old.createdAt||new Date().toISOString()
   };
   db.players[found.jid]=fresh;
   logStaff(db,phone,'resetplayer',target+' account reset to fresh registration');
   return '♻️ *PLAYER ACCOUNT RESET*\\n'+
    'Player: '+(fresh.whatsappName||'Player')+'\\n'+
    'Account restored to fresh registration.\\n'+
    'Starter, dragons, party/den, Berries, bank, items, levels, quests, achievements, titles, charms and other game progress were cleared.\\n'+
    'WhatsApp identity and staff role were preserved.';
  });
  return reply(result);
 }
};
