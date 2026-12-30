import {readDatabase} from '../lib/database.js';
import {ensureCollection,activeDragon} from '../lib/collection.js';
import {ensureMoves,speciesMoves} from '../lib/moves.js';
import {isColossusEntity} from '../lib/colossus-moves.js';

const safe=value=>String(value??'').replace(/[\u0000-\u001F*_~]/g,'').slice(0,80);
const hpState=d=>{
 const hp=Number(d.hp??0),max=Math.max(1,Number(d.maxHp??hp??1));
 if(hp<=0)return 'Fainted';
 if(d.statusCondition||d.status)return String(d.statusCondition||d.status).toLowerCase();
 if(hp/max<=0.25)return 'Critical';
 if(hp/max<=0.5)return 'Wounded';
 return 'Fine';
};
const isColossus=d=>isColossusEntity(d);
const hpBar=d=>{
 const max=Math.max(1,Number(d.maxHp??d.hp??1));
 const ratio=Math.max(0,Math.min(1,Number(d.hp??0)/max));
 const filled=Math.round(ratio*10);
 return '▰'.repeat(filled)+'▱'.repeat(10-filled);
};

function dragonDetails(d,index,prefix,allMoves=false){
 ensureMoves(d);
 const maxHp=Math.max(1,Number(d.maxHp??d.hp??1)),moves=allMoves?speciesMoves(d).slice(0,6):d.moves.slice(0,isColossus(d)?6:4);
 const colossus=isColossus(d),title=colossus?'🌌 *SHANGRI-LA FRONTIER | COLOSSUS*':'🐉 *HUNTER SYSTEM | DRAGON*';
 const hp=Number(d.hp)||0,atk=Number(d.attack)||0,def=Number(d.defense)||0,spd=Number(d.speed)||0;
 const bar=hpBar(d);
 return [
  '✧ ═══ ◈ '+(colossus?'𝐂𝐎𝐋𝐎𝐒𝐒𝐔𝐒 𝐃𝐎𝐒𝐒𝐈𝐄𝐑':'𝐃𝐑𝐀𝐆𝐎𝐍 𝐒𝐎𝐔𝐋 𝐒𝐂𝐀𝐍')+' ◈ ═══ ✧',
  title,
  '          🜂 𝐀𝐒𝐓𝐑𝐀𝐋 𝐄𝐍𝐓𝐈𝐓𝐘 𝐋𝐈𝐍𝐊',
  '',
  '🌌 𝐈𝐃𝐄𝐍𝐓𝐈𝐅𝐈𝐂𝐀𝐓𝐈𝐎𝐍  /  𝐒𝐂𝐀𝐍',
  '『 '+safe(d.species)+' 』',
  'CLASS  ▸ '+safe(d.types?.join?.(' / ')||d.combatType||d.dragonClass|| (colossus?'COLOSSUS / UNIQUE':'Unclassified')),
  'THREAT  ▸ '+(colossus?'UNIQUE • LV.100':'LV.'+(Number(d.level)||1)),
  'EXPERIENCE  ▸ '+(Number(d.xp)||0).toLocaleString('en-US')+' XP',
  '',
  '❤️ 𝐕𝐈𝐓𝐀𝐋𝐒  /  𝐂𝐎𝐌𝐁𝐀𝐓 𝐃𝐀𝐓𝐀',
  '❤️ HP  '+hp.toLocaleString('en-US')+' / '+maxHp.toLocaleString('en-US'),
  bar+'  '+hpState(d).toUpperCase(),
  '⚔️ ATK  '+atk.toLocaleString('en-US')+'   🛡️ DEF  '+def.toLocaleString('en-US'),
  '⚡ SPD  '+spd.toLocaleString('en-US'),
  'CONDITION  ▸ '+hpState(d).toUpperCase(),
  '',
  '⚔️ 𝐄𝐐𝐔𝐈𝐏𝐏𝐄𝐃 𝐓𝐄𝐂𝐇𝐍𝐈𝐐𝐔𝐄𝐒',
  ...d.moves.slice(0,(colossus?6:4)).map((m,i)=>'▸ '+String(i+1).padStart(2,'0')+'  '+safe(m.name)),
  allMoves?'\n◈ *SKILL ARCHIVE / SIX TECHNIQUES*\n'+moves.slice(0,colossus?6:16).map((m,i)=>'▸ '+String(i+1).padStart(2,'0')+' '+safe(m.name)+'  ['+safe(m.type||'Unknown')+' | POW '+(m.power??'—')+' | ACC '+(m.accuracy??100)+'%]').join('\n'):'',
  '',
  '━━━━━━━━━━ ✦ ━━━━━━━━━━',
  '🐉 FORMATION LINK  /  '+prefix+'party',
  '🔮 SKILL ARCHIVE  /  '+prefix+'party '+(index+1)+' --moves',
  '_Astral scan complete. Soul-link stable._'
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
   const d=p.dragons.find(x=>x&&typeof x==='object'&&x.id===id);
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
   '✧ ═══ ◈ 𝐑𝐈𝐃𝐄𝐑 𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 ◈ ═══ ✧',
   'RIDER  /  '+safe(p.whatsappName||p.username||sender.split('@')[0]),
   '🧬 ROSTER  /  '+count+' OF 6 LINKS ACTIVE',
   '⚡ FIELD LEAD  /  '+(lead?safe(lead.species):'NONE AVAILABLE'),
   '━━━━━━━━━━ ✦ ━━━━━━━━━━',
   ...rows,
   '🔮 𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒',
   'Inspect: '+prefix+'party <1-6>',
   'Techniques: '+prefix+'party <1-6> --moves',
   'Transfer to den: '+prefix+'transfer <party position> den',
   '⌬ END OF FORMATION SIGNAL ⌬'
  ].join('\n\n'));
 }
};
