import {updateDatabase} from '../lib/database.js';
import {evolveDragon} from '../lib/ascension.js';
import {sendDragonCardForDragon} from './dragoncard.js';
export default {name:'evolve',requiresStarter:true,description:'Ascend dragons with matching evolution stones',async execute({sender,reply,args,prefix,sock,message}){
 const slot=Number(args[0]),key=(args[1]||'').toLowerCase().replace(/[-_]/g,'');
 if(!Number.isInteger(slot)||slot<1||!key)return reply('Usage: '+prefix+'evolve 1 strikestone');
 const r=await updateDatabase(db=>{
  const player=db.players?.[sender];
  if(!player)return {error:'Register first.'};
  const result=evolveDragon(player,slot,key);
  if(result.error)return result;
  return {message:result.message,dragon:structuredClone(player.dragons[slot-1])};
 });
 if(r.error)return reply(r.error);
 await reply('✨ *ASCENSION COMPLETE*\n\n'+r.message+'\n\n🖼️ Updated Dragon Archive card follows.');
 try{
  await sendDragonCardForDragon(r.dragon,sock,message.key.remoteJid,message);
 }catch(error){
  console.error('Post-evolution dragon card failed:',error?.message||error);
  await reply('⚠️ Evolution succeeded, but the updated card could not be generated. Use '+prefix+'dragoncard owned '+slot+' to retry.');
 }
}};
