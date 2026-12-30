import {updateDatabase} from '../lib/database.js';
import {teachPendingMove} from '../lib/moves.js';
import {card} from '../lib/theme.js';

export default {
 name:'teach',
 aliases:['learn'],
 requiresStarter:true,
 description:'Teach a waiting move by replacing one of your dragon moves (slot 1-4)',
 async execute({sender,reply,args,prefix}){
  const choice=args.join(' ').trim();
  if(!choice)return reply(card('TEACH A DRAGON MOVE',[
   '🐉 A dragon learns a new move when it levels up.',
   'Pick which old move to replace.',
   '',
   '⚡ Easy way: '+prefix+'teach 1-4',
   'Example: '+prefix+'teach 2 forgets move 2.',
   '📜 Named way: '+prefix+'remove --<old move name>',
   '',
   'Use '+prefix+'moves <dragon> to see the current moves.'
  ]));
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender],dragon=p?.dragons?.find(d=>d.pendingMoveLearn);
   if(!dragon)return {error:'No dragon is waiting to learn a move. Battle or level up first.'};
   const pending=dragon.pendingMoveLearn;
   if(pending.expiresAt&&pending.expiresAt<=Date.now())return {error:'⌛ That move offer expired. Gain XP again to see the next lesson.'};
   return teachPendingMove(dragon,choice);
  });
  if(result.error)return reply('🐉 *DRAGON TRAINING*\n'+result.error);
  return reply(card('TECHNIQUE MASTERED',[
   '🐉 '+result.dragon+' learned *'+result.learned+'*!',
   '↪ Forgot: '+result.replaced+' (slot '+result.slot+')',
   '📜 '+ (result.description||'A new dragon technique joins the loadout.'),
   '',
   '⚔️ Ready to battle: '+prefix+'battlefight <1-4>'
  ])+(result.nextPending?'\n\n✨ Another move is waiting! Use '+prefix+'teach again.':''));
 }
};
