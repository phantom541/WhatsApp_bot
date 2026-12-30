import {randomInt} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';

const SYMBOLS=[
  {symbol:'🍋',weight:50,multiplier:0},
  {symbol:'🍇',weight:50,multiplier:0},
  {symbol:'🍒',weight:50,multiplier:1},
  {symbol:'🍀',weight:40,multiplier:3},
  {symbol:'💰',weight:30,multiplier:5}
];
const TOTAL_WEIGHT=SYMBOLS.reduce((sum,item)=>sum+item.weight,0);
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,4,8],[2,4,6]];
const MAX_BET=20000;
const TARGET_WIN_CHANCE=60;
export const SLOT_WIN_CHANCE=TARGET_WIN_CHANCE;

function roll(){
 const n=randomInt(TOTAL_WEIGHT);
 let cursor=0;
 for(const item of SYMBOLS){cursor+=item.weight;if(n<cursor)return item.symbol;}
 return SYMBOLS[0].symbol;
}
export function evaluateGrid(grid){
 const wins=[];
 for(let i=0;i<LINES.length;i++){
  const [a,b,c]=LINES[i],symbol=grid[a];
  if(symbol===grid[b]&&symbol===grid[c]){
   const rule=SYMBOLS.find(x=>x.symbol===symbol);
   if(rule&&rule.multiplier>0)wins.push({line:i+1,symbol,multiplier:rule.multiplier});
  }
 }
 return wins;
}
export function rollGrid(){
 const winningSpin=randomInt(100)<TARGET_WIN_CHANCE;
 // Rejection-sample weighted grids so the displayed symbol weights stay in use,
 // while the overall chance of at least one paying line is exactly 60%.
 for(;;){
  const grid=Array.from({length:9},roll);
  const wins=evaluateGrid(grid);
  if(Boolean(wins.length)===winningSpin)return {grid,wins};
 }
}
// Apply a bet to a spin. Payout is the total returned; net is profit or loss after the bet.
export function settleSpin(grid,bet){
 const rawWins=evaluateGrid(grid);
 const wins=rawWins.map(x=>({...x,payout:Math.floor(bet*x.multiplier)}));
 const payout=wins.reduce((sum,x)=>sum+x.payout,0);
 const net=payout-bet;
 return {wins,payout,net,outcome:net>0?'WIN':net===0?'PUSH':'LOSS'};
}
export default {name:'slot',aliases:['bet'],description:'Spin the 3x3 dragon slot machine (100-20,000 Berries)',async execute({sender,reply,args,prefix}){
 const bet=Number(args[0]);
 if(!Number.isSafeInteger(bet)||bet<100||bet>MAX_BET)return reply('🎰 Usage: '+prefix+'slot <amount> (100-'+MAX_BET.toLocaleString('en-US')+' Berries).');
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const balance=Math.max(0,Number(p.coins)||0);
  if(balance<bet)return {error:'Not enough Berries. Pouch: '+balance.toLocaleString('en-US')+'.'};
  const {grid}=rollGrid();
  const settled=settleSpin(grid,bet);
  p.coins=balance-bet+settled.payout;
  return {grid,...settled,balance:p.coins,bet};
 });
 if(result.error)return reply('🎰 '+result.error);
 const rows=[result.grid.slice(0,3),result.grid.slice(3,6),result.grid.slice(6,9)];
 const gridText=rows.map(row=>'┃ '+row.join('  ')+' ┃').join('\n');
 const winText=result.wins.length
  ?'\n🎉 *Paying lines*\n'+result.wins.map(x=>'Line '+x.line+': '+x.symbol+' ×3  •  '+x.multiplier+'x  •  returns '+x.payout.toLocaleString('en-US')).join('\n')
  :'\nNo paying line on this spin.';
 const netText=result.net>0?'+'+result.net.toLocaleString('en-US'):result.net===0?'±0':'-'+Math.abs(result.net).toLocaleString('en-US');
 const outcome=result.outcome==='WIN'?'WIN 🎉':result.outcome==='PUSH'?'PUSH (bet returned)':'LOSS';
 return reply('╭━━━『 🎰 DRAGON SLOT 』━━━╮\n┏━━━━━━━━━━━━━━┓\n'+gridText+'\n┗━━━━━━━━━━━━━━┛\n┃ 🪙 Bet: '+result.bet.toLocaleString('en-US')+' Berries\n┃ 📤 Total return: '+result.payout.toLocaleString('en-US')+' Berries\n┃ 📊 Net: '+netText+' Berries\n┃ 🏆 Outcome: '+outcome+winText+'\n┃ 👛 Pouch: '+result.balance.toLocaleString('en-US')+' Berries\n╰━━━━━━━━━━━━━━━━━━━╯\n🍒 1x  •  🍀 3x  •  💰 5x  •  5 paylines');
}};
