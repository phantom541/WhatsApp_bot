import {randomInt} from 'node:crypto';
import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {cooldownRemaining,setCooldown} from '../lib/cooldowns.js';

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
const TARGET_WIN_CHANCE=45;

function roll(){
 const n=randomInt(TOTAL_WEIGHT);
 let cursor=0;
 for(const item of SYMBOLS){cursor+=item.weight;if(n<cursor)return item.symbol;}
 return SYMBOLS[0].symbol;
}
function evaluate(grid){
 const wins=[];
 for(let i=0;i<LINES.length;i++){
  const [a,b,c]=LINES[i],symbol=grid[a];
  if(symbol===grid[b]&&symbol===grid[c]){
   const rule=SYMBOLS.find(x=>x.symbol===symbol);
   if(rule.multiplier>0)wins.push({line:i+1,symbol,multiplier:rule.multiplier,payout:rule.multiplier});
  }
 }
 return wins;
}
function rollGrid(){
 const winningSpin=randomInt(100)<TARGET_WIN_CHANCE;
 // Rejection-sample weighted grids so the displayed symbol weights stay in use,
 // while the overall chance of at least one paying line is exactly 45%.
 for(;;){
  const grid=Array.from({length:9},roll);
  const wins=evaluate(grid);
  if(Boolean(wins.length)===winningSpin)return {grid,wins};
 }
}
export default {name:'slot',aliases:['bet'],description:'Spin the weighted 3×3 five-payline slot machine (100–20,000 Berries)',async execute({sender,phone,reply,args,prefix}){
 const bet=Number(args[0]);
 if(!Number.isSafeInteger(bet)||bet<100||bet>MAX_BET)return reply('Usage: '+prefix+'slot <amount> (100–20,000 Berries).');
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const role=roleOf(db,phone),now=Date.now();
  if(!['mod','owner','creator'].includes(role)){
   const wait=cooldownRemaining(p,'slot',10000,now,'lastSlotAt');
   if(wait>0)return {error:'Slot cooldown: wait '+Math.ceil(wait/1000)+' seconds.'};
  }
  const balance=Math.max(0,Number(p.coins)||0);
  if(balance<bet)return {error:'Not enough Berries. Pouch: '+balance.toLocaleString('en-US')+'.'};
  const {grid,wins}=rollGrid();
  const paidWins=wins.map(x=>({...x,payout:bet*x.multiplier}));
  const payout=paidWins.reduce((sum,x)=>sum+x.payout,0);
  p.coins=balance-bet+payout;
  setCooldown(p,'slot',10000,now,'lastSlotAt');
  return {grid,wins:paidWins,payout,balance:p.coins,bet};
 });
 if(result.error)return reply(result.error);
 const rows=[result.grid.slice(0,3),result.grid.slice(3,6),result.grid.slice(6,9)];
 const gridText=rows.map(row=>'┃ '+row.join('  ')+' ┃').join('\n');
 const winText=result.wins.length
  ?'\n🎉 *Winning lines*\n'+result.wins.map(x=>'Line '+x.line+': '+x.symbol+' ×3 ('+x.multiplier+'x) = +'+x.payout.toLocaleString('en-US')).join('\n')+'\nTotal payout: '+result.payout.toLocaleString('en-US')+' Berries'
  :'\nNo winning line. Bet lost.';
 return reply('🎰 *COCO SLOT*\n┏━━━━━━━━━━━━━━┓\n'+gridText+'\n┗━━━━━━━━━━━━━━┛\nBet: '+result.bet.toLocaleString('en-US')+' Berries'+winText+'\nPouch: '+result.balance.toLocaleString('en-US')+' Berries\nWin chance: 45% · Five paylines: 3 rows + 2 diagonals.');
}};