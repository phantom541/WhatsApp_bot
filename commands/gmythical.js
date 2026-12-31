import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {mythicalInfo,recordMythicalAcquisition} from '../lib/mythicals.js';
import {equipTopMythicalMoves} from '../lib/moves.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {addDragon,ensureCollection} from '../lib/collection.js';

export default {
 name:'gmythical',
 aliases:['givemythical','mythicalgift'],
 description:'Creator-only gift of a Mythical dragon to a player',
 async execute({phone,reply,args,prefix,message}){
  const resolved=targetFromMessage(message,args);
  const target=resolved.target;
  const rest=resolved.fromContext?resolved.args:resolved.args.slice(1);
  const speciesName=rest.join(' ').trim();
  if(!target||!speciesName)return reply('Usage: '+prefix+'gmythical <player number|tag|reply> <Mythical name>\nExample: '+prefix+'gmythical 267XXXXXXXX Astravolt');
  const r=await updateDatabase(db=>{
   if(roleOf(db,phone)!=='creator')return {error:'⛔ Only the Creator can give a Mythical dragon to another player.'};
   const myth=mythicalInfo(speciesName);
   if(!myth)return {error:'Unknown Mythical: '+speciesName+'. Use '+prefix+'mythicals.'};
   const found=targetPlayer(db,target);
   if(!found)return {error:'Player not found.'};
   const p=found.player;ensureCollection(p);
   const level=100;
   const dragon=createCapturedDragon({species:myth.species,level});
   if(!dragon)return {error:'Could not create that Mythical.'};
   dragon.isStarter=false;
   equipTopMythicalMoves(dragon);
   recordMythicalAcquisition(dragon,'creator-gift',phoneDigits(phone));
   const location=addDragon(p,dragon);
   logStaff(db,phoneDigits(phone),'gmythical',myth.species+' Lv'+level+' to '+target+' '+location);
   return {species:dragon.species,level,location,passive:dragon.ability};
  });
  if(r.error)return reply(r.error);
  return reply('🌟 *MYTHICAL GIFTED*\n\n'+
   '🐉 *'+r.species+'* Lv.'+r.level+'\n'+
   '✦ Passive: '+r.passive+'\n'+
   '⚔️ Top four unique-type techniques equipped.\n'+
   '📦 Added to '+r.location+'.\n'+
   '📜 Recorded in the dragon acquisition history and the staff audit log.');
 }
};
