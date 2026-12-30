import {updateDatabase} from '../lib/database.js';
import {replaceMove,ensureMoves,describeMove} from '../lib/moves.js';
import {card} from '../lib/theme.js';

export default {
 name:'replacemove',
 requiresStarter:true,
 description:'Permanently replace an equipped move from the reserve list',
 async execute({sender,reply,args,prefix}){
  const n=Number(args[0]),slot=Number(args[1]),name=args.slice(2).join(' ');
  if(!name)return reply(card('REPLACE A MOVE',[
   '🐉 Choose a dragon, a move slot and a reserve move.',
   'Usage: '+prefix+'replacemove <dragon #> <slot 1-4> <move name>',
   'Example: '+prefix+'replacemove 1 2 Thunder Crash',
   'See reserve moves with '+prefix+'moves 1'
  ]));
  const result=await updateDatabase(db=>{
   const p=db.players?.[sender],d=p?.dragons?.[n-1];
   if(!d)return 'Dragon not found.';
   ensureMoves(d);
   const error=replaceMove(d,slot,name);
   if(error)return error;
   const learned=d.moves[slot-1];
   return {dragon:d.species,learned:learned.name,slot,description:learned.description||describeMove(learned.name,learned.type,learned.power)};
  });
  if(typeof result==='string')return reply('🐉 *DRAGON TRAINING*\n'+result);
  return reply(card('MOVE REPLACED',[
   '🐉 '+result.dragon+' now knows '+result.learned+' in slot '+result.slot+'.',
   '📜 '+result.description,
   '⚔️ Use '+prefix+'battlefight '+result.slot+' in battle.'
  ]));
 }
};
