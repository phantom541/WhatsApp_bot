import {updateDatabase} from '../lib/database.js';
import {ensureMoves,promoteMoveLearn,describeMove} from '../lib/moves.js';
import {mythicalTypeConflict} from '../lib/mythicals.js';
import {card} from '../lib/theme.js';

export default {
 name:'remove',
 requiresStarter:true,
 description:'Forget an equipped move when a dragon is learning a new one',
 async execute({sender,reply,args,prefix}){
  const requested=args.join(' ').replace(/^--/,'').trim();
  if(!requested)return reply(card('FORGET A MOVE',[
   'Use this while a dragon is waiting to learn a new move.',
   '⚡ Easier: '+prefix+'teach 1-4',
   '📜 By name: '+prefix+'remove --<move name>'
  ]));
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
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
   if(slot<0)return {error:'That move is not equipped. Choose one of: '+dragon.moves.map(m=>m.name).join(', ')};
   if(mythicalTypeConflict(dragon,pending.move,slot))return {error:'Mythical dragons cannot equip two moves of the same type. Choose a different move to replace.'};
   const old=dragon.moves[slot];
   if(dragon.moves.length!==4)return {error:'Move loadout is invalid. Your dragon must have exactly four equipped moves.'};
   dragon.lostMoves||=[];
   if(!dragon.lostMoves.includes(old.name))dragon.lostMoves.push(old.name);
   dragon.moves[slot]={...pending.move,description:pending.move.description||describeMove(pending.move.name,pending.move.type,pending.move.power)};
   delete dragon.pendingMoveLearn;
   promoteMoveLearn(dragon);
   return {dragon:dragon.species,learned:pending.move.name,replaced:old.name,description:pending.move.description,nextPending:Boolean(dragon.pendingMoveLearn)};
  });
  if(result.error)return reply('🐉 *DRAGON TRAINING*\n'+result.error);
  return reply(card('TECHNIQUE MASTERED',[
   '🐉 '+result.dragon+' learned *'+result.learned+'*!',
   '↪ Forgot: '+result.replaced,
   '📜 '+(result.description||'A new dragon technique joins the loadout.'),
   '',
   '⚔️ Use '+prefix+'battlefight <1-4> to try it.'
  ])+(result.nextPending?'\n\n✨ Another move is waiting! Use '+prefix+'teach again.':''));
 }
};
