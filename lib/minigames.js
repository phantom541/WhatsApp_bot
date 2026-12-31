import {randomInt} from 'node:crypto';
import {ALL_DRAGON_SPECIES,dragonSpeciesInfo,normalizeDragonName} from './dragons.js';

export const todayKey=()=>new Date().toISOString().slice(0,10);
const pick=(list,rng=randomInt)=>list[rng(list.length)];
export function canPay(player,amount){
 const coins=Number(player?.coins);
 return Number.isSafeInteger(amount)&&amount>0&&Number.isSafeInteger(coins)&&coins>=amount;
}

// Egg hunt: hide three eggs, one is a dud. Dig one spot per hunt.
export const EGG_HUNT_COOLDOWN=30*60*1000;
export const EGG_SPOTS=3;
export const EGG_ITEMS=['potion','superpotion','guardtonic'];
export function eggHuntDud(rng=randomInt){return 1+rng(EGG_SPOTS);}
export function openEgg(spot,dud,rng=randomInt){
 if(!Number.isInteger(spot)||spot<1||spot>EGG_SPOTS)return {error:'Choose an egg spot from 1 to 3.'};
 if(spot===dud)return {kind:'dud'};
 const roll=rng(100);
 if(roll<35)return {kind:'berries',amount:10+rng(31)};
 if(roll<60)return {kind:'xp',amount:15+rng(26)};
 return {kind:'item',item:pick(EGG_ITEMS,rng)};
}

// Guess the Dragon: three clues, up to three tries, faster answers pay more.
export const GUESS_REWARD=20;
export const GUESS_SPEED_BONUS=10;
export const GUESS_SPEED_WINDOW=10*1000;
export const GUESS_MAX_TRIES=3;
export const GUESS_DURATION=2*60*1000;
export const GUESS_COOLDOWN=60*1000;
const GUESS_SPECIES=ALL_DRAGON_SPECIES.filter(d=>!d.evolutionStage);
export function pickGuessSpecies(avoid,rng=randomInt){
 let index=rng(GUESS_SPECIES.length);
 for(let tries=0;tries<8&&GUESS_SPECIES.length>1&&GUESS_SPECIES[index].species===avoid;tries++)index=rng(GUESS_SPECIES.length);
 return GUESS_SPECIES[index].species;
}
export function guessClues(species){
 const info=dragonSpeciesInfo(species),words=String(species).split(/\s+/);
 return [
  'Class: '+(info?.dragonClass||'Unknown'),
  'Rarity: '+(info?.rarity||'Unknown')+' • Power tier: '+(info?.powerTier||1)+'/5',
  'Initials: '+words.map(word=>word[0].toUpperCase()+'.').join(' ')+' • Words: '+words.length
 ];
}
export function checkGuess(species,answer){
 return Boolean(answer)&&normalizeDragonName(species)===normalizeDragonName(answer);
}
export function guessReward(elapsedMs){
 return GUESS_REWARD+(elapsedMs<=GUESS_SPEED_WINDOW?GUESS_SPEED_BONUS:0);
}

// Dice duel: two players, two dice each, ties reroll. The house takes a small cut.
export const DICE_MIN_BET=100;
export const DICE_MAX_BET=20000;
export const DICE_CUT_RATE=0.05;
export const DICE_LOBBY_MS=2*60*1000;
const die=rng=>1+rng(6);
export function rollTwo(rng=randomInt){
 const a=[die(rng),die(rng)],b=[die(rng),die(rng)];
 return {a,b,aTotal:a[0]+a[1],bTotal:b[0]+b[1]};
}
export function resolveDiceDuel(rng=randomInt){
 for(;;){const roll=rollTwo(rng);if(roll.aTotal!==roll.bTotal)return roll;}
}
export function dicePot(bet){
 const pot=bet*2,cut=Math.floor(pot*DICE_CUT_RATE);
 return {pot,cut,prize:pot-cut};
}

// Memory match: three pairs, five tries.
export const MEMORY_PAIRS=3;
export const MEMORY_MAX_TRIES=5;
export const MEMORY_DAILY_LIMIT=3;
export const MEMORY_FAST_TRIES=4;
export const MEMORY_REWARDS={fast:60,slow:25};
export const MEMORY_EMOJI=['🐉','🔥','⚡','🌊','🪨','🌪️','❄️','🌿','💎','⭐'];
export function memoryReward(attempts){return attempts<=MEMORY_FAST_TRIES?MEMORY_REWARDS.fast:MEMORY_REWARDS.slow;}
export function createMemoryGame(rng=randomInt){
 const pool=[...MEMORY_EMOJI],pairs=[];
 for(let i=0;i<MEMORY_PAIRS;i++){
  const j=i+rng(pool.length-i);
  [pool[i],pool[j]]=[pool[j],pool[i]];
  pairs.push(pool[i]);
 }
 const cards=[...pairs,...pairs];
 for(let i=cards.length-1;i>0;i--){const j=rng(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
 return {cards,matched:[],attempts:0,active:true};
}
export function flipMemory(game,a,b){
 if(!game||!Array.isArray(game.cards)||game.cards.length!==MEMORY_PAIRS*2)return {error:'No active memory game. Start one with !memory.'};
 if(!game.active)return {error:'No active memory game. Start one with !memory.'};
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>game.cards.length||b>game.cards.length)return {error:'Pick two card numbers from 1 to '+game.cards.length+'.'};
 if(a===b)return {error:'Pick two different cards.'};
 const ia=a-1,ib=b-1;
 if(!Array.isArray(game.matched))game.matched=[];
 if(game.matched.includes(ia)||game.matched.includes(ib))return {error:'That card is already matched.'};
 game.attempts=(Number(game.attempts)||0)+1;
 const isMatch=game.cards[ia]===game.cards[ib];
 if(isMatch&&!game.matched.includes(ia))game.matched.push(ia,ib);
 const complete=game.matched.length===game.cards.length;
 const failed=!complete&&game.attempts>=MEMORY_MAX_TRIES;
 if(complete||failed)game.active=false;
 return {a:ia,b:ib,isMatch,complete,failed,attempts:game.attempts,matched:[...game.matched],reward:complete?memoryReward(game.attempts):0};
}

// Lucky nest: one open per day, seven-day streak doubles the reward.
export const NEST_CHOICES=3;
export const NEST_STREAK_BONUS=7;
export const NEST_ITEMS=EGG_ITEMS;
export function nestStreak(lastDate,streak,today,yesterday){
 return lastDate===yesterday?Math.max(1,Number(streak)||1)+1:1;
}
export function openNest(choice,streak=1,rng=randomInt){
 if(!Number.isInteger(choice)||choice<1||choice>NEST_CHOICES)return {error:'Choose a nest from 1 to 3.'};
 const doubled=Number(streak)>0&&Number(streak)%NEST_STREAK_BONUS===0;
 const roll=rng(100);
 if(roll<40)return {kind:'berries',amount:(10+rng(21))*(doubled?2:1),doubled};
 if(roll<70)return {kind:'xp',amount:(20+rng(31))*(doubled?2:1),doubled};
 return {kind:'item',item:pick(NEST_ITEMS,rng),doubled};
}

// Speed quiz race: first three correct answers win Berries.
export const RACE_DURATION=2*60*1000;
export const RACE_PLACES=[30,20,10];
export const RACE_MAX_WINNERS=RACE_PLACES.length;
export function raceReward(place){return RACE_PLACES[place-1]||0;}

// Slot tournament: five scored spins each, highest total wins the entry pot.
export const SLOT_TOURNEY_SPINS=5;
export const SLOT_TOURNEY_MIN_ENTRY=100;
export const SLOT_TOURNEY_MAX_ENTRY=5000;
export const SLOT_TOURNEY_LOBBY_MS=5*60*1000;
export const SLOT_TOURNEY_MAX_PLAYERS=6;
export function slotTourneyScores(players,spin){
 return players.map(id=>{
  const spins=[],total=0;
  let sum=0;
  for(let i=0;i<SLOT_TOURNEY_SPINS;i++){const payout=Math.max(0,Math.floor(Number(spin())||0));spins.push(payout);sum+=payout;}
  return {id,total:sum,spins,best:spins.length?Math.max(...spins):0};
 });
}
export function slotTourneyWinner(scores){
 return [...scores].sort((a,b)=>b.total-a.total||b.best-a.best)[0]||null;
}

// Arcade record: wins per game and total Berries won, saved in player.minigames.
export const ARCADE_GAMES=['eggHunt','guess','dice','memory','nest','race','slotTourney'];
export const ARCADE_GAME_LABELS={
 eggHunt:'Egg Hunt',
 guess:'Guess the Dragon',
 dice:'Dice Duel',
 memory:'Memory Match',
 nest:'Lucky Nest',
 race:'Speed Quiz Race',
 slotTourney:'Slot Tournament'
};
export function arcadeWins(player){
 const wins=player?.minigames?.wins;
 if(!wins||typeof wins!=='object')return 0;
 return ARCADE_GAMES.reduce((sum,game)=>sum+Math.max(0,Math.floor(Number(wins[game])||0)),0);
}
export function recordArcadeWin(player,game,berries=0){
 if(!player||!ARCADE_GAMES.includes(game))return {error:'Unknown mini-game.'};
 player.minigames||={};
 const wins=player.minigames.wins&&typeof player.minigames.wins==='object'?player.minigames.wins:{};
 wins[game]=Math.max(0,Math.floor(Number(wins[game])||0))+1;
 player.minigames.wins=wins;
 const gain=Math.max(0,Math.floor(Number(berries)||0));
 player.minigames.rewards=Math.max(0,Math.floor(Number(player.minigames.rewards)||0))+gain;
 return {game,wins:wins[game],totalWins:arcadeWins(player),rewards:player.minigames.rewards};
}
export function arcadeStandings(players,limit=10){
 const max=Math.max(1,Math.floor(Number(limit)||10));
 return Object.entries(players||{})
  .filter(([,p])=>p)
  .map(([id,p])=>({
   id,
   name:p.whatsappName||p.username||'Rider',
   wins:arcadeWins(p),
   rewards:Math.max(0,Math.floor(Number(p.minigames?.rewards)||0)),
   games:Object.fromEntries(ARCADE_GAMES.map(game=>[game,Math.max(0,Math.floor(Number(p.minigames?.wins?.[game])||0))]))
  }))
  .filter(row=>row.wins>0||row.rewards>0)
  .sort((a,b)=>b.wins-a.wins||b.rewards-a.rewards||a.name.localeCompare(b.name))
  .slice(0,max);
}
