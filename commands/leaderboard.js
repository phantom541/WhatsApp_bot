import {readDatabase} from '../lib/database.js';
import {riderRank} from '../lib/rider-progression.js';
const safe=s=>String(s||'Rider').replace(/[\u0000-\u001F*_~`]/g,'').slice(0,45);
export default {
 name:'leaderboard',
 aliases:['lb'],
 description:'Global rider leaderboard',
 async execute({reply,args=[]}){
  const db=await readDatabase();
  const metric=String(args[0]||'xp').toLowerCase();
  const allowed=['xp','coins','dragons','wins','quiz'];
  if(!allowed.includes(metric))return reply('📊 Choose: xp, coins, dragons, wins or quiz.');
  const rows=Object.values(db.players||{}).filter(Boolean).map(p=>{
   const pouch=Math.max(0,Number(p.coins)||0),bank=Math.max(0,Number(p.bank)||0);
   return {name:safe(p.whatsappName||p.username),xp:Math.max(0,Number(p.xp)||0),rank:riderRank(p),pouch,bank,gold:pouch+bank,dragons:Array.isArray(p.dragons)?p.dragons.length:0,wins:Math.max(0,Number(p.engagement?.wins)||0),quiz:Math.max(0,Number(p.triviaStats?.correct)||0)};
  });
  rows.sort((a,b)=>b[metric]-a[metric]||b.xp-a.xp||a.name.localeCompare(b.name));
  return reply('👑 *GLOBAL RIDER LEADERBOARD* 👑\n━━━━━━━━━━━━━━━━━━\n'+(rows.slice(0,10).map((p,i)=>'*#'+(i+1)+'*\n🏮 *Rider:* '+p.name+'\n🎏 *Experience:* '+p.xp.toLocaleString('en-US')+'\n🏅 *Rank:* '+p.rank+'\n💰 *Total Berries:* '+p.gold.toLocaleString('en-US')+'\n🏦 *Bank:* '+p.bank.toLocaleString('en-US')+'\n👛 *Pouch:* '+p.pouch.toLocaleString('en-US')+'\n🐉 *Total Dragons:* '+p.dragons.toLocaleString('en-US')+'\n⚔️ *Battle Wins:* '+p.wins.toLocaleString('en-US')+'\n🍁 *Trivia Wins:* '+p.quiz.toLocaleString('en-US')).join('\n\n')||'No registered riders yet.')+'\n━━━━━━━━━━━━━━━━━━\n🏆 Rankings are global across all registered riders.\nSort by: '+metric.toUpperCase()+'  •  '+ 'Use '+(args[0]?'!lb xp':'!lb coins')+' to change the ranking.');
 }
};
