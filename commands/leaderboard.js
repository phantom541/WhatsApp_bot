import {readDatabase} from '../lib/database.js';
import {riderRank,riderScore} from '../lib/rider-progression.js';

const safe=s=>String(s||'Rider').replace(/[\u0000-\u001F*_~]/g,'').slice(0,42);
const fmt=n=>Math.max(0,Number(n)||0).toLocaleString('en-US');

export default {
 name:'leaderboard',
 aliases:['lb'],
 description:'Global rider standings',
 async execute({reply,args=[],prefix='!'}) {
  const db=await readDatabase();
  const requested=String(args[0]||'rider').toLowerCase();
  const metric=requested==='xp'?'rider':requested;
  const allowed=['rider','coins','dragons','wins','quiz'];
  if(!allowed.includes(metric))return reply('⟡ 𝐍𝐄𝐗𝐔𝐒 : 𝐅𝐈𝐋𝐓𝐄𝐑𝐒 ⟡\n\n'+prefix+'lb rider | coins | dragons | wins | quiz');

  const rows=Object.values(db.players||{}).filter(Boolean).map(p=>{
   const pouch=Math.max(0,Number(p.coins)||0),bank=Math.max(0,Number(p.bank)||0);
   return {
    name:safe(p.whatsappName||p.username||'Rider'),
    riderPoints:riderScore(p),
    riderXp:Math.max(0,Number(p.riderXp)||0),
    rank:riderRank(p),
    wealth:pouch+bank,
    dragons:Array.isArray(p.dragons)?p.dragons.length:0,
    wins:Math.max(0,Number(p.engagement?.wins)||0),
    quiz:Math.max(0,Number(p.triviaStats?.correct)||0)
   };
  });
  const key=metric==='rider'?'riderPoints':metric==='coins'?'wealth':metric;
  rows.sort((a,b)=>b[key]-a[key]||b.riderXp-a.riderXp||a.name.localeCompare(b.name));
  const top=rows.slice(0,10);
  if(!top.length)return reply('🌌 𝐍𝐄𝐗𝐔𝐒 𝐒𝐘𝐒𝐓𝐄𝐌\n\nNo registered riders detected.\n\n⌬ Awaiting first soul-link.');

  const label=metric==='rider'?'RIDER RANK':metric==='coins'?'TOTAL WEALTH':metric==='dragons'?'DRAGON COLLECTION':metric==='wins'?'BATTLE VICTORIES':'QUIZ RECORD';
  const value=p=>metric==='rider'?p.rank+'  ✦  '+fmt(p.riderXp)+' XP':fmt(p[key])+' '+metric.toUpperCase();
  const medals=['🥇','🥈','🥉'];
  const podium=top.slice(0,3).map((p,i)=>'✧ '+medals[i]+'  0'+(i+1)+'  /  '+(i===0?'APEX':i===1?'ASCENDANT':'ELITE')+'\n\n*'+p.name+'*\n🐉 '+p.rank+'\n💠 '+value(p)).join('\n\n◈ ─────── ◈\n\n');
  const rest=top.slice(3).map((p,i)=>'〔 '+String(i+4).padStart(2,'0')+' 〕  *'+p.name+'*\n\n✦ '+value(p)+'\n🐲 '+p.dragons+' Dragon Links').join('\n\n');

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
   '⌬ '+prefix+'lb rider  /  coins  /  dragons',
   '⌬ '+prefix+'lb wins   /  quiz',
   '',
   '🌠 RIDER = progression score',
   '🪙 COINS = pouch + bank'
  ].filter(Boolean).join('\n'));
 }
};
