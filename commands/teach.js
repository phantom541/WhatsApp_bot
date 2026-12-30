import {updateDatabase} from '../lib/database.js';
import {teachPendingMove} from '../lib/moves.js';

export default {
 name:'teach',
 aliases:['learn'],
 requiresStarter:true,
 description:'Teach a waiting move by replacing party dragon slot 1-4',
 async execute({sender,reply,args,prefix}){
  const choice=args.join(' ').trim();
  if(!choice)return reply('📜 *TEACH A NEW MOVE*\nUsage: '+prefix+'teach <1-4 | old move name>\nExample: '+prefix+'teach 2 replaces your dragon\'s second equipped move.\nSee '+prefix+'remove --<old move name> for the named option.');
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender],dragon=p?.dragons?.find(d=>d.pendingMoveLearn);
   if(!dragon)return {error:'No dragon is waiting to learn a move. Level up or use an XP item first.'};
   const pending=dragon.pendingMoveLearn;
   if(pending.expiresAt&&pending.expiresAt<=Date.now())return {error:'⌛ That move offer expired. Gain XP again to trigger the next lesson.'};
   return teachPendingMove(dragon,choice);
  });
  if(result.error)return reply(result.error);
  return reply('╭━━━ 🐉 *TECHNIQUE MASTERED* ━━━╮\n┃ ✦ '+result.dragon+' learned '+result.learned+'\n┃ ↪ Replaced '+result.replaced+' in slot '+result.slot+'\n╰━━━━━━━━━━━━━━━━━━╯\n📜 '+result.description+'\n⚔️ Your four-move loadout is ready. Use '+prefix+'battlefight <1-4>.\n'+(result.nextPending?'\n✨ Another move is waiting! Use '+prefix+'teach again.':''));
 }
};
