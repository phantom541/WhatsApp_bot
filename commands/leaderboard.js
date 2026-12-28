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
  if(!top.length)return reply('╔══ 🏆 RIDER CIRCUIT ══╗\nNo registered riders have entered the standings yet.');
  const podium=top.slice(0,3).map((p,i)=>['🥇','🥈','🥉'][i]+' *'+p.name+'*\n'+(metric==='rider'?p.rank+'  •  '+fmt(p.riderXp)+' XP':fmt(p[key])+' '+metric.toUpperCase())).join('\n\n');
  const field=top.slice(3).map((p,i)=>(i+4)+'. '+p.name+'  |  '+fmt(p[key])+'\n   '+p.rank+'  •  '+p.dragons+' dragons').join('\n');
  const telemetry=top.slice(0,3).map((p,i)=>(i+1)+'. '+p.rank+'  •  '+p.dragons+' dragons  •  '+p.wins+' wins').join('\n');
  return reply('╭────── 🏆 RIDER CIRCUIT ──────╮\nGLOBAL STANDINGS  /  TOP '+top.length+'\nSORT PROTOCOL  /  '+metric.toUpperCase()+'\n╰──────────────────────────────╯\n\n'+podium+(field?'\n\n┄┄┄┄┄ THE CHASING PACK ┄┄┄┄┄\n'+field:'')+'\n\n╭────── RIDER TELEMETRY ──────╮\n'+telemetry+'\n╰────────────────────────────╯\nFILTERS  /  '+prefix+'lb rider | coins | dragons | wins | quiz\nRIDER = progression score  •  COINS = pouch + bank');
 }
};
