import {updateDatabase} from '../lib/database.js';
import {ensureCollection,PARTY_LIMIT} from '../lib/collection.js';

export default {
 name:'transfer',
 requiresStarter:true,
 description:'Move dragons between party and den',
 async execute({sender,reply,args,prefix}){
  const position=Number(args[0]),destination=(args[1]||'').toLowerCase();
  if(!Number.isInteger(position)||position<1||!['party','den'].includes(destination)){
   return reply('Usage: '+prefix+'transfer <position> party|den (position in the roster you are moving FROM)');
  }
  const result=await updateDatabase(db=>{
   const p=db.players[sender];
   if(!p)return 'Player profile not found.';
   ensureCollection(p);
   if(p.activeEncounter)return 'Cannot transfer during battle.';
   const source=destination==='party'?'den':'party';
   const id=p[source][position-1];
   if(!id)return source==='den'?'No dragon at den position '+position+'.':'No dragon at party position '+position+'.';
   const d=p.dragons.find(x=>x&&typeof x==='object'&&x.id===id);
   if(!d)return 'That dragon could not be found in your collection.';
   if(destination==='party'&&p.party.length>=PARTY_LIMIT)return 'Party is full (six dragons).';
   if(destination==='den'&&p.party.length<=1)return 'Keep at least one dragon in your party.';
   p[source]=p[source].filter(dragonId=>dragonId!==id);
   p[destination].push(id);
   if(p.activeDragonId===id&&destination==='den')p.activeDragonId=p.party[0];
   if(destination==='den')return 'Successfully transferred Party Position '+position+' to your Den!';
   return 'Successfully transferred Den Position '+position+' to your Party!';
  });
  return reply('🐉 '+result);
 }
};
