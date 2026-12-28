import {readDatabase} from '../lib/database.js';
import {riderRank,riderScore} from '../lib/rider-progression.js';

const safe=s=>String(s||'Rider').replace(/[\u0000-\u001F*_~]/g,'').slice(0,42);
const fmt=n=>Math.max(0,Number(n)||0).toLocaleString('en-US');

export default {
 name:'leaderboard',
 aliases:['lb'],
 description:'Global rider standings',
 async execute({reply,args=[],prefix='!'}){
  const db=await readDatabase();
  const requested=String(args[0]||'rider').toLowerCase();
  const metric=requested==='xp'?'rider':requested;
  const allowed=['rider','coins','dragons','wins','quiz'];
  if(!allowed.includes(metric))return reply('📡 BOARD FILTERS\n'+prefix+'lb rider | coins | dragons | wins | quiz');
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
  if(!top.length)return reply('╔════════ SYSTEM NOTICE ════════╗\\nNo registered players detected.\\n╚═══════════════════════════════╝');
  const label=metric==='rider'?'RIDER RANK':metric==='coins'?'TOTAL WEALTH':metric==='dragons'?'DRAGON COLLECTION':metric==='wins'?'BATTLE VICTORIES':'QUIZ RECORD';
  const value=p=>metric==='rider'?p.rank+'  /  '+fmt(p.riderXp)+' XP':fmt(p[key])+' '+metric.toUpperCase();
  const podium=top.slice(0,3).map((p,i)=>'【 '+['#01 / ELITE',' #02 / ELITE','#03 / ELITE'][i]+' 】\\n*'+p.name+'*\\n'+value(p)).join('\\n\\n');
  const rest=top.slice(3).map((p,i)=>String(i+4).padStart(2,'0')+'  ▸  *'+p.name+'*\\n      '+value(p)+'  ·  '+p.dragons+' Dragons').join('\\n');
  return reply('╔═══════ SYSTEM / RANKING ═══════╗\\n▸ PLAYER LEADERBOARD  ·  TOP '+top.length+'\\n▸ SORT : '+label+'\\n╚═══════════════════════════════╝\\n\\n《 TOP RIDERS 》\\n\\n'+podium+(rest?'\\n\\n《 RANKING LIST 》\\n'+rest:'')+'\\n\\n╔═══════ SYSTEM INDEX ═════════╗\\nSCORE  /  '+metric.toUpperCase()+'\\nDRAGONS  /  COLLECTION\\nWINS  /  BATTLE RECORD\\n╚══════════════════════════════╝\\n\\n[ SYSTEM COMMAND ]\\n'+prefix+'lb rider | coins | dragons | wins | quiz\\nRIDER = progression score  ·  COINS = pouch + bank');
 }
};
