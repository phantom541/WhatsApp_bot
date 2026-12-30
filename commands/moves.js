import {readDatabase} from '../lib/database.js';
import {ensureMoves,availableMoves,moveSlotLimit} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {dragonProfile} from '../lib/dragon-combat-profile.js';
import {card,moveCard,safe} from '../lib/theme.js';

export default {
 name:'moves',
 aliases:['skills','moveset'],
 requiresStarter:true,
 description:'View a dragon move loadout and reserve moves',
 async execute({sender,reply,prefix,args}){
  const p=(await readDatabase()).players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  const n=Number(args[0]||1),d=p.dragons?.[n-1];
  if(!d)return reply('Dragon not found. See '+prefix+'dragons.');
  ensureMoves(d);
  const profile=dragonProfile(d.species,d.dragonClass);
  const colossusList=colossusMoves(d);
  const colossal=Boolean(colossusList);
  const moves=colossal?colossusList:(d.moves||[]);
  const limit=moveSlotLimit(d);
  const title=colossal?'COLOSSUS ARSENAL':'DRAGON LOADOUT';
  const pending=d.pendingMoveLearn;
  const lines=[
   '🌌 *Unit:* '+(d.species)+(colossal?'  •  👑 COLOSSUS':'  •  🐉 DRAGON'),
   '✦ *Level:* '+d.level+'  •  *Class:* '+safe(profile.label)+'  •  *Type:* '+safe(profile.type),
   '📦 *Equipped:* '+moves.length+'/'+limit+' techniques',
   '',
   pending?'✨ *NEW MOVE WAITING:* '+pending.move?.name+'\n⚡ Learn it: '+prefix+'teach 1-'+Math.min(4,moves.length)+'\n':''
  ];
  const footer=[
   '━━━━━━━━━━ ✦ ━━━━━━━━━━',
   '⚔️ Use: '+prefix+'battlefight <1-'+limit+'>',
   colossal?'👑 Colossus: all 6 techniques are usable in battle.':'🐉 Dragon: 4 active moves. New moves unlock as it grows.'
  ];
  const reserve=colossal?[]:availableMoves(d);
  if(!colossal){
   footer.push('','📚 *Reserve techniques:* '+(reserve.length?reserve.length+' waiting in the dragon scroll':'None'));
   if(reserve.length)footer.push(reserve.map(m=>'▫ '+safe(m.name)+'  •  PWR '+m.power+'  •  '+m.accuracy+'%').join('\n'));
  }
  const body=[card(title,lines).replace(/\n$/,''),...moves.map((m,i)=>moveCard(m,i+1,prefix)),footer.join('\n')];
  return reply(body.join('\n'));
 }
};
