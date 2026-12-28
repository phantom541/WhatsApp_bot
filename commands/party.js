import {readDatabase} from '../lib/database.js';
import {ensureCollection,activeDragon} from '../lib/collection.js';
import {ensureMoves,speciesMoves} from '../lib/moves.js';

const safe=value=>String(value??'').replace(/[\u0000-\u001F*_~`]/g,'').slice(0,80);
const hpState=d=>{
 const hp=Number(d.hp??0),max=Math.max(1,Number(d.maxHp??hp??1));
 if(hp<=0)return 'Fainted';
 if(d.statusCondition||d.status)return String(d.statusCondition||d.status).toLowerCase();
 if(hp/max<=0.25)return 'Critical';
 if(hp/max<=0.5)return 'Wounded';
 return 'Fine';
};
const isColossus=d=>Boolean(d.isColossus||d.rarity==='Colossus');
const moveDescription=m=>m.description||('A '+String(m.type||'mystic')+' technique that strikes the opponent with focused force.');
const hpBar=d=>{const max=Math.max(1,Number(d.maxHp??d.hp??1)),ratio=Math.max(0,Math.min(1,Number(d.hp??0)/max));const filled=Math.round(ratio*10);return '▰'.repeat(filled)+'▱'.repeat(10-filled)};

function dragonDetails(d,index,prefix,allMoves=false){
 ensureMoves(d);
 const maxHp=Math.max(1,Number(d.maxHp??d.hp??1)),moves=allMoves?speciesMoves(d):d.moves.slice(0,4);
 return [
  (isColossus(d)?'🌌 *COLOSSUS PROFILE*':'🐉 *DRAGON PROFILE*'),
  '━━━━━━━━━━━━━━━━━━',
  '🎴 *Name:* '+safe(d.species),
  '🎏 *Gender:* '+safe(d.gender||'Unknown'),
  '🔰 *Types:* '+safe(d.types?.join?.(' / ')||d.combatType||d.dragonClass||'Unknown'),
  '🏹 *Level:* '+(Number(d.level)||1),
  '🌟 *XP:* '+(Number(d.xp)||0),
  '♻️ *State:* '+hpState(d),
  '🔋 *HP:* '+(Number(d.hp)||0)+' / '+maxHp,
  '⚡ *Speed:* '+(d.speed??'—'),
  '🛡️ *Defense:* '+(d.defense??'—'),
  '⚔️ *Attack:* '+(d.attack??'—'),
  '🟨 *Gigantamax Factor:* '+(d.gigantamaxFactor||d.gigantamax?'Yes':'No'),
  '♟️ *Moves:* '+moves.slice(0,4).map(m=>safe(m.name)).join(', '),
  allMoves?'\n📖 *MOVE DETAILS*\n'+moves.map((m,i)=>'*'+(i+1)+'. '+safe(m.name)+'*\n🎗 Type: '+safe(m.type||'Unknown')+'  •  🎃 Power: '+(m.power??'—')+'  •  🎐 Accuracy: '+(m.accuracy??100)+'%').join('\n\n'):'\nUse '+prefix+'party '+(index+1)+' --moves to view the full move list.',
  '━━━━━━━━━━━━━━━━━━'
 ].filter(Boolean).join('\n');
}
export default {
 name:'party',
 description:'Show your six-member party or inspect a party slot',
 async execute({sender,reply,prefix,args=[]}){
  const db=await readDatabase(),p=db.players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  ensureCollection(p);
  const requested=String(args[0]??'').trim();
  if(requested){
   if(!/^\\d+$/.test(requested))return reply('Usage: '+prefix+'party <1-6> [--moves]');
   const slot=Number(requested);
   if(slot<1||slot>6)return reply('Choose a party slot from 1 to 6.');
   const id=p.party[slot-1];if(!id)return reply('Party slot '+slot+' is empty.');
   const d=p.dragons.find(x=>x.id===id);if(!d)return reply('That creature could not be found in your collection.');
   return reply(dragonDetails(d,slot-1,prefix,args.includes('--moves')));
  }
  const lead=activeDragon(p);
  const rows=p.party.slice(0,6).map((id,i)=>{
   const d=p.dragons.find(x=>x.id===id);
   if(!d)return '╭─ SLOT '+String(i+1).padStart(2,'0')+' ───────────────\\n│ EMPTY POSITION\\n╰────────────────────────';
   const hp=Number(d.hp)||0,max=Math.max(1,Number(d.maxHp)||hp||1);
   const label=isColossus(d)?'COLOSSUS':'DRAGON';
   const marker=lead?.id===d.id?' ◀ ACTIVE':'';
   return '╭─ '+label+' / POSITION '+String(i+1).padStart(2,'0')+' ───────\\n│ '+safe(d.species)+marker+'\\n│ LV '+(Number(d.level)||1)+'  •  XP '+(Number(d.xp)||0).toLocaleString('en-US')+'\\n│ HP '+hp.toLocaleString('en-US')+'/'+max.toLocaleString('en-US')+'  '+hpBar(d)+'\\n│ STATUS: '+hpState(d).toUpperCase()+'\\n╰────────────────────────';
  });
  while(rows.length<6)rows.push('╭─ SLOT '+String(rows.length+1).padStart(2,'0')+' ───────────────\\n│ EMPTY POSITION\\n╰────────────────────────');
  const count=p.party.filter(id=>p.dragons.some(d=>d.id===id)).length;
  return reply(['╔═══════ 🐉 RIDER FORMATION ═══════╗','RIDER  /  '+safe(p.whatsappName||p.username||sender.split('@')[0]),'FORMATION CAPACITY  '+count+' OF 6','ACTIVE LEAD  /  '+(lead?safe(lead.species):'NONE SELECTED'),'╚══════════════════════════════════╝',...rows,'┌─ FIELD MANUAL ─────────────────','Inspect: '+prefix+'party <1-6>','Move data: '+prefix+'party <1-6> --moves','A fainted dragon cannot lead a battle.','└────────────────────────────────'].join('\\n\\n'));
