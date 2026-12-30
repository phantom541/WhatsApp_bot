import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {clearAllCooldowns} from '../lib/cooldowns.js';

const SECTIONS={
 starter:p=>{p.starter=null;p.starterChosen=false;},
 dragons:p=>{p.dragons=[];p.party=[];p.den=[];},
 pouch:p=>{p.coins=100;},
 bank:p=>{p.bank=0;},
 items:p=>{p.inventory=[];p.charms=[];p.equippedCharm=null;},
 level:p=>{p.level=1;p.xp=0;p.riderXp=0;},
 quests:p=>{p.quests={};p.questProgress={};p.questsClaimed=[];},
 achievements:p=>{p.achievementsClaimed=[];p.achievements=[];},
 titles:p=>{p.titles=[];p.equippedTitle=null;},
 colossi:p=>{p.colossalBeasts=[];p.colossi=[];},
 eyes:p=>{p.seaEyes=0;p.eyes=[];},
 cooldowns:p=>clearAllCooldowns(p,Object.keys(p).filter(k=>/At$/.test(k))),
 engagement:p=>{delete p.engagement;},
 travel:p=>{p.region=null;p.location=null;p.travelHistory=[];},
};
const FRESH={
 coins:100,bank:0,level:1,xp:0,dragons:[],inventory:[],cooldowns:{},
};

export default {
 name:'resetplayer',
 description:'Owner/Creator reset all or selected player game data',
 async execute({phone,reply,args,prefix}){
  const target=phoneDigits(args[0]||'');
  if(target.length<8||target.length>15)return reply(
   '♻️ *PLAYER RESET*\n'+
   prefix+'resetplayer NUMBER all\n'+
   prefix+'resetplayer NUMBER <section>\n'+
   'Sections: starter, dragons, pouch, bank, items, level, quests, achievements, titles, colossi, eyes, cooldowns, engagement, travel\n'+
   'Example: '+prefix+'resetplayer 267XXXXXXXX dragons\n'+
   'Owner or Creator only. Use all for a complete fresh account reset.'
  );
  const action=(args[1]||'help').toLowerCase();
  if(action==='help'||!action)return reply(
   '♻️ *PLAYER RESET OPTIONS*\n'+
   prefix+'resetplayer NUMBER all\n'+
   prefix+'resetplayer NUMBER <section>\n'+
   'Sections: starter, dragons, pouch, bank, items, level, quests, achievements, titles, colossi, eyes, cooldowns, engagement, travel\n'+
   'Example: '+prefix+'resetplayer 267XXXXXXXX pouch\n'+
   'Owner or Creator only. WhatsApp identity and staff roles are preserved.'
  );
  const result=await updateDatabase(db=>{
   if(!['owner','creator'].includes(roleOf(db,phone)))return '⛔ Owner or Creator access required.';
   const found=targetPlayer(db,target);if(!found)return 'Player not found.';
   const p=found.player;
   if(action==='all'){
    const fresh={...FRESH,whatsappName:p.whatsappName||'Player',phoneNumber:p.phoneNumber||null,playerId:p.playerId,createdAt:p.createdAt||new Date().toISOString()};
    db.players[found.jid]=fresh;
    logStaff(db,phone,'resetplayer-all',target);
    return '♻️ *FULL PLAYER RESET COMPLETE*\nPlayer restored to fresh registration with 100 Berries. Game progress cleared. Identity and staff role preserved.';
   }
   const reset=SECTIONS[action];
   if(!reset)return 'Unknown section. Use '+prefix+'resetplayer NUMBER help.';
   reset(p);
   logStaff(db,phone,'resetplayer-'+action,target);
   return '♻️ Reset section *'+action+'* for '+(p.whatsappName||'player')+'. Other account data was left untouched.';
  });
  return reply(result);
 }
};
