import {readDatabase} from '../lib/database.js';
import {ensureCollection,activeDragon} from '../lib/collection.js';
import {ensureMoves,speciesMoves} from '../lib/moves.js';

const safe=value=>String(value??'').replace(/[\u0000-\u001F*_~]/g,'').slice(0,80);
const hpState=d=>{
 const hp=Number(d.hp??0),max=Math.max(1,Number(d.maxHp??hp??1));
 if(hp<=0)return 'Fainted';
 if(d.statusCondition||d.status)return String(d.statusCondition||d.status).toLowerCase();
 if(hp/max<=0.25)return 'Critical';
 if(hp/max<=0.5)return 'Wounded';
 return 'Fine';
};
const isColossus=d=>Boolean(d.isColossus||d.rarity==='Colossus');
const hpBar=d=>{
 const max=Math.max(1,Number(d.maxHp??d.hp??1));
 const ratio=Math.max(0,Math.min(1,Number(d.hp??0)/max));
 const filled=Math.round(ratio*10);
 return '▰'.repeat(filled)+'▱'.repeat(10-filled);
};

function dragonDetails(d,index,prefix,allMoves=false){
 ensureMoves(d);
 const maxHp=Math.max(1,Number(d.maxHp??d.hp??1)),moves=allMoves?speciesMoves(d):d.moves.slice(0,4);
 return [
  isColossus(d)?'🌌 *COLOSSUS DOSSIER*':'🐉 *DRAGON DOSSIER*',
  '━━━━━━━━━━━━━━━━━━',
  'IDENTITY  /  '+safe(d.species),
  'CLASS  /  '+safe(d.types?.join?.(' • ')||d.combatType||d.dragonClass||'Unclassified'),
  'LEVEL  /  '+(Number(d.level)||1)+'     XP  /  '+(Number(d.xp)||0).toLocaleString('en-US'),
  'VITALS  /  '+(Number(d.hp)||0)+' of '+maxHp+' HP',
  'CONDITION  /  '+hpState(d).toUpperCase(),
  'ATTACK  /  '+(d.attack??'—')+'     DEFENCE  /  '+(d.defense??'—'),
  'SPEED  /  '+(d.speed??'—'),
  'GENDER  /  '+safe(d.gender||'Unknown'),
  'GIGANTAMAX  /  '+(d.gigantamaxFactor||d.gigantamax?'YES':'NO'),
  '',
  'EQUIPPED TECHNIQUES',
  ...d.moves.slice(0,4).map((m,i)=>(i+1)+'. '+safe(m.name)),
  allMoves?'\nAVAILABLE SPECIES MOVES\n'+moves.map((m,i)=>(i+1)+'. '+safe(m.name)+'  ['+safe(m.type||'Unknown')+' / PWR '+(m.power??'—')+' / ACC '+(m.accuracy??100)+'%]').join('\n'):'',
  '',
  'RETURN TO FORMATION  /  '+prefix+'party'
 ].join('\n');
}

export default {
 name:'party',
 description:'View the six-member rider formation or inspect a creature',
 async execute({sender,reply,prefix,args=[]}){
  const db=await readDatabase(),p=db.players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  ensureCollection(p);
  const requested=String(args[0]??'').trim();
  if(requested){
   if(!/^\d+$/.test(requested))return reply('Usage: '+prefix+'party <1-6> [--moves]');
   const slot=Number(requested);
   if(slot<1||slot>6)return reply('Choose a formation position from 1 to 6.');
   const id=p.party[slot-1];
   if(!id)return reply('Position '+slot+' is vacant.');
   const d=p.dragons.find(x=>x.id===id);
   if(!d)return reply('That creature could not be found in your collection.');
   return reply(dragonDetails(d,slot-1,prefix,args.includes('--moves')));
  }
  const lead=activeDragon(p);
  const rows=p.party.slice(0,6).map((id,i)=>{
   const d=p.dragons.find(x=>x.id===id);
   if(!d)return '╭─ POSITION '+String(i+1).padStart(2,'0')+' ───────────\n│ VACANT\n╰────────────────────────';
   const hp=Number(d.hp)||0,max=Math.max(1,Number(d.maxHp)||hp||1);
   const category=isColossus(d)?'COLOSSUS':'DRAGON';
   const active=lead?.id===d.id?'  ◀ FIELD LEAD':'';
   return '╭─ '+category+'  /  '+String(i+1).padStart(2,'0')+' ─────────\n│ '+safe(d.species)+active+'\n│ LEVEL '+(Number(d.level)||1)+'  •  XP '+(Number(d.xp)||0).toLocaleString('en-US')+'\n│ HP '+hp.toLocaleString('en-US')+'/'+max.toLocaleString('en-US')+'\n│ '+hpBar(d)+'  '+hpState(d).toUpperCase()+'\n╰────────────────────────';
  });
  while(rows.length<6)rows.push('╭─ POSITION '+String(rows.length+1).padStart(2,'0')+' ───────────\n│ VACANT\n╰────────────────────────');
  const count=p.party.filter(id=>p.dragons.some(d=>d.id===id)).length;
  return reply([
   '╔══════ 🐉 RIDER FORMATION ══════╗',
   'RIDER  /  '+safe(p.whatsappName||p.username||sender.split('@')[0]),
   'ROSTER  /  '+count+' OF 6 POSITIONS FILLED',
   'FIELD LEAD  /  '+(lead?safe(lead.species):'NONE AVAILABLE'),
   '╚═══════════════════════════════╝',
   ...rows,
   '┌─ FIELD MANUAL ────────────────',
   'Inspect: '+prefix+'party <1-6>',
   'Techniques: '+prefix+'party <1-6> --moves',
   '└───────────────────────────────'
  ].join('\n\n'));
 }
};
