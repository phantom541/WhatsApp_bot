import {readDatabase} from '../lib/database.js';
import {arcadeStandings,ARCADE_GAME_LABELS,ARCADE_GAMES} from '../lib/minigames.js';

const safe=s=>String(s||'Rider').replace(/[\u0000-\u001F*_~]/g,'').slice(0,42);
const fmt=n=>Math.max(0,Number(n)||0).toLocaleString('en-US');
const medals=['🥇','🥈','🥉'];

export default {
 name:'arcadelb',
 aliases:['arcadeleaderboard','arcadeboard'],
 description:'Phantom Arcade leaderboard: top riders by total mini-game wins and rewards',
 async execute({reply,prefix='!'}){
  const db=await readDatabase();
  const rows=arcadeStandings(db.players,10).map(row=>({...row,name:safe(row.name)}));
  if(!rows.length){
   return reply('🕹️ *PHANTOM ARCADE LEADERBOARD*\n\nNo mini-game wins yet.\nPlay one with '+prefix+'egghunt, '+prefix+'guessdragon, '+prefix+'dice, '+prefix+'memory, '+prefix+'nest, '+prefix+'race or '+prefix+'slottourney.');
  }
  const lines=['🕹️ *PHANTOM ARCADE LEADERBOARD*','Top riders by total mini-game wins.','━━━━━━━━━━━━━━'];
  rows.forEach((row,index)=>{
   const place=index<3?medals[index]:'#'+(index+1);
   lines.push(place+' *'+row.name+'* — '+fmt(row.wins)+' win'+(row.wins===1?'':'s')+' • '+fmt(row.rewards)+' Berries');
   const games=ARCADE_GAMES.filter(game=>row.games[game]>0).map(game=>ARCADE_GAME_LABELS[game]+' '+row.games[game]).join(' • ');
   if(games)lines.push('   '+games);
  });
  lines.push('','💰 Rewards = Berries won from mini-games.','Rank order: total wins, then total rewards.');
  return reply(lines.join('\n'));
 }
};
