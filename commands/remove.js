import {updateDatabase} from '../lib/database.js';
import {ensureMoves,promoteMoveLearn} from '../lib/moves.js';

export default {
 name:'remove',
 requiresStarter:true,
 description:'Replace an equipped move with a newly unlocked move',
 async execute({sender,reply,args,prefix}){
  const requested=args.join(' ').replace(/^--/,'').trim();
  if(!requested)return reply('Usage: '+prefix+'remove --<move name>. Use this only while a dragon is waiting to learn a new move.');
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first.'};
   const dragon=p.dragons?.find(d=>d.pendingMoveLearn);
   if(!dragon)return {error:'No dragon is waiting to learn a move.'};
   const pending=dragon.pendingMoveLearn;
   if(pending.expiresAt&&pending.expiresAt<=Date.now()){
    delete dragon.pendingMoveLearn;
    promoteMoveLearn(dragon);
    return {error:'⌛ The move-learning choice expired and was cancelled.'};
   }
   ensureMoves(dragon);
   const slot=dragon.moves.findIndex(m=>String(m.name).toLowerCase()===requested.toLowerCase());
   if(slot<0)return {error:'That move is not equipped. Choose one of these: '+dragon.moves.map(m=>m.name).join(', ')};
   const old=dragon.moves[slot];
   if(dragon.moves.length!==4)return {error:'Move loadout is invalid. Your dragon must have exactly four equipped moves.'};
   dragon.lostMoves||=[];
   if(!dragon.lostMoves.includes(old.name))dragon.lostMoves.push(old.name);
   dragon.moves[slot]={...pending.move};
   delete dragon.pendingMoveLearn;
   promoteMoveLearn(dragon);
   return {dragon:dragon.species,learned:pending.move.name,replaced:old.name};
  });
  if(result.error)return reply(result.error);
  return reply('✨ *MOVE LEARNED!*\n🐉 '+result.dragon+' learned *'+result.learned+'*!\n↪ Replaced: '+result.replaced+'\nYour dragon still has four equipped moves.');
 }
};
