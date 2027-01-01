import {readDatabase} from '../lib/database.js';
import {riderRank,riderPhase,riderPhaseCount,riderXpNeeded} from '../lib/rider-progression.js';

const safe=s=>String(s||'Rider').replace(/[\u0000-\u001F*_~]/g,'').slice(0,42);
const fmt=n=>Math.max(0,Number(n)||0).toLocaleString('en-US');

export function leaderboardPositionMarker(position){\n const markers={1:'🥇',2:'🥈',3:'🥉',4:'4️⃣',5:'5️⃣',6:'6️⃣',7:'7️⃣',8:'8️⃣',9:'9️⃣',10:'🔟'};\n return markers[position]||String(position)+'.';\n}\n\nfunction totalRiderXp(player){
 const level=Math.max(1,Math.min(12,Math.floor(Number(player.riderLevel)||1)));
 const phase=riderPhase(player);
 let total=0;
 for(let l=1;l<level;l++){
  for(let ph=1;ph<=riderPhaseCount(l);ph++)total+=riderXpNeeded(l,ph);
 }
 for(let ph=1;ph<phase;ph++)total+=riderXpNeeded(level,ph);
 total+=Math.max(0,Number(player.riderXp)||0);
 if(level===12&&phase===riderPhaseCount(level))total+=Math.max(0,Number(player.ascensionXp)||0);
 return total;
}

export default {
 name:'leaderboard',
 aliases:['lb'],
 description:'Global rider standings',
 async execute({reply,args=[],prefix='!'}) {
  const db=await readDatabase();
  const requested=String(args[0]||'rider').toLowerCase();
  const metric=requested==='xp'?'rider':requested;
  const allowed=['rider','coins','dragons','wins','quiz'];
  if(!allowed.includes(metric))return reply('⟡ 𝐍𝐄𝐗𝐔𝐒 : 𝐅𝐈𝐋𝐓𝐄𝐑𝐒 ⟡\n\n'+prefix+'lb rider | berries | dragons | wins | quiz');

  const rows=Object.values(db.players||{}).filter(Boolean).map(p=>{
   const pouch=Math.max(0,Number(p.coins)||0),bank=Math.max(0,Number(p.bank)||0);
   return {
    name:safe(p.whatsappName||p.username||'Rider'),
    riderXp:totalRiderXp(p),
    rank:riderRank(p),
    wealth:pouch+bank,
    dragons:Array.isArray(p.dragons)?p.dragons.length:0,
    wins:Math.max(0,Number(p.engagement?.wins)||0),
    quiz:Math.max(0,Number(p.triviaStats?.correct)||0)
   };
  });
  const key=metric==='rider'?'riderXp':metric==='berries'?'wealth':metric;
  rows.sort((a,b)=>b[key]-a[key]||a.name.localeCompare(b.name));
  const top=rows.slice(0,10);
  if(!top.length)return reply('🌌 𝐍𝐄𝐗𝐔𝐒 𝐒𝐘𝐒𝐓𝐄𝐌\n\nNo registered riders detected.\n\n⌬ Awaiting first soul-link.');

  const label=metric==='rider'?'TOTAL RIDER XP':metric==='coins'?'TOTAL WEALTH':metric==='dragons'?'DRAGON COLLECTION':metric==='wins'?'BATTLE VICTORIES':'QUIZ RECORD';
  const value=p=>metric==='rider'?p.rank+'  ✦  '+fmt(p.riderXp)+' TOTAL XP':fmt(p[key])+' '+metric.toUpperCase();
  const medals=['🥇','🥈','🥉'];
  const podium=top.slice(0,3).map((p,i)=>'✧ '+medals[i]+'  0'+(i+1)+'  /  '+(i===0?'APEX':i===1?'ASCENDANT':'ELITE')+'\n\n*'+p.name+'*\n🐉 '+p.rank+'\n💠 '+value(p)).join('\n\n◈ ─────── ◈\n\n');
  const rest=top.slice(3).map((p,i)=>leaderboardPositionMarker(i+4)+'  *'+p.name+'*\n\n✦ '+value(p)+'\n🐲 '+p.dragons+' Dragon Links').join('\n\n');

  return reply([
   '✧ ════ ◈ 𝐍 𝐄 𝐗 𝐔 𝐒 ◈ ════ ✧',
   '',
   '          🌌 𝐀𝐒𝐓𝐑𝐀𝐋 𝐒𝐓𝐀𝐍𝐃𝐈𝐍𝐆𝐒',
   '',
   '       ⌬ GLOBAL RIDER RANK  /  TOP '+top.length,
   '       ⚡ SORT PROTOCOL  /  '+label,
   '',
   '━━━━━━━━━━ ✦ ━━━━━━━━━━',
   '',
   '        🔮 𝐓𝐇𝐄 𝐀𝐏𝐄𝐗 𝐓𝐑𝐈𝐀𝐃',
   '',
   podium,
   '',
   rest?'━━━━━━━━━━ ◈ ━━━━━━━━━━\n\n       🜂 𝐑𝐀𝐍𝐊 𝐒𝐈𝐆𝐍𝐀𝐋𝐒\n\n'+rest:'',
   '',
   '━━━━━━━━━━ ✧ ━━━━━━━━━━',
   '',
   '        💠 𝐍𝐄𝐗𝐔𝐒 𝐅𝐈𝐋𝐓𝐄𝐑𝐒',
   '',
   '⌬ '+prefix+'lb rider  /  berries  /  dragons',
   '⌬ '+prefix+'lb wins   /  quiz',
   '',
   '🌠 RIDER = total accumulated progression XP',
   '🍓 BERRIES = pouch + bank'
  ].filter(Boolean).join('\n'));
 }
};
