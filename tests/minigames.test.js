import test from 'node:test';
import assert from 'node:assert/strict';
import {SHORTCUTS} from '../lib/command-aliases.js';
import {arcadeStandings,arcadeWins,checkGuess,createMemoryGame,dicePot,EGG_SPOTS,eggHuntDud,flipMemory,guessClues,guessReward,GUESS_REWARD,GUESS_SPEED_BONUS,GUESS_SPEED_WINDOW,MEMORY_FAST_TRIES,MEMORY_MAX_TRIES,MEMORY_PAIRS,MEMORY_REWARDS,memoryReward,nestStreak,openEgg,openNest,raceReward,recordArcadeWin,resolveDiceDuel,rollTwo,SLOT_TOURNEY_SPINS,slotTourneyScores,slotTourneyWinner} from '../lib/minigames.js';
import egghunt from '../commands/egghunt.js';
import guessdragon from '../commands/guessdragon.js';
import dice from '../commands/dice.js';
import memory from '../commands/memory.js';
import nest from '../commands/nest.js';
import race from '../commands/race.js';
import slottourney from '../commands/slottourney.js';
import arcadelb from '../commands/arcadelb.js';

const seq=values=>{let i=0;return ()=>{const value=values[i%values.length];i++;return value;};};

test('egg hunt: one dud spot and rewards stay in range',()=>{
 assert.equal(eggHuntDud(seq([0])),1);
 assert.equal(eggHuntDud(seq([2])),EGG_SPOTS);
 assert.deepEqual(openEgg(2,2),{kind:'dud'});
 const berries=openEgg(1,2,seq([0,30]));
 assert.deepEqual(berries,{kind:'berries',amount:40});
 assert.deepEqual(openEgg(1,2,seq([34,0])),{kind:'berries',amount:10});
 assert.deepEqual(openEgg(1,2,seq([35,30])),{kind:'xp',amount:45});
 assert.deepEqual(openEgg(1,2,seq([60,1])),{kind:'item',item:'superpotion'});
 assert.ok(openEgg(0,2).error);
 assert.ok(openEgg(4,2).error);
});

test('guess dragon: clues, answers and speed reward',()=>{
 const clues=guessClues('Night Fury');
 assert.ok(clues[0].includes('strike')||clues[0].includes('Strike'));
 assert.ok(clues[2].includes('N. F.'));
 assert.equal(checkGuess('Night Fury','night-fury'),true);
 assert.equal(checkGuess('Night Fury','Gronckle'),false);
 assert.equal(checkGuess('Night Fury',''),false);
 assert.equal(guessReward(0),GUESS_REWARD+GUESS_SPEED_BONUS);
 assert.equal(guessReward(GUESS_SPEED_WINDOW),GUESS_REWARD+GUESS_SPEED_BONUS);
 assert.equal(guessReward(GUESS_SPEED_WINDOW+1),GUESS_REWARD);
});

test('dice duel: rolls total 2 to 12, ties reroll and the house takes 5%',()=>{
 const roll=rollTwo(seq([0,0,5,5]));
 assert.deepEqual(roll,{a:[1,1],b:[6,6],aTotal:2,bTotal:12});
 const duel=resolveDiceDuel(seq([0,0,0,0,5,5,0,0]));
 assert.equal(duel.aTotal,12);
 assert.equal(duel.bTotal,2);
 assert.deepEqual(dicePot(1000),{pot:2000,cut:100,prize:1900});
});

test('memory match: three pairs, five tries, fast prize at four tries or fewer',()=>{
 const game=createMemoryGame(seq([0]));
 assert.equal(game.cards.length,MEMORY_PAIRS*2);
 const counts=Object.values(game.cards.reduce((map,card)=>{map[card]=(map[card]||0)+1;return map;},{}));
 assert.equal(counts.length,MEMORY_PAIRS);
 assert.ok(counts.every(count=>count===2));
 assert.equal(memoryReward(MEMORY_FAST_TRIES),MEMORY_REWARDS.fast);
 assert.equal(memoryReward(MEMORY_MAX_TRIES),MEMORY_REWARDS.slow);
 // Match all three pairs in three tries.
 const win={cards:['A','B','C','A','B','C'],matched:[],attempts:0,active:true};
 assert.equal(flipMemory(win,1,4).isMatch,true);
 assert.equal(flipMemory(win,2,5).isMatch,true);
 const last=flipMemory(win,3,6);
 assert.equal(last.complete,true);
 assert.equal(last.reward,MEMORY_REWARDS.fast);
 assert.equal(win.active,false);
 // Complete on the fifth try pays the smaller prize.
 const slow={cards:['A','B','C','A','B','C'],matched:[],attempts:0,active:true};
 flipMemory(slow,1,2);flipMemory(slow,1,3);
 flipMemory(slow,1,4);flipMemory(slow,2,5);
 const fifth=flipMemory(slow,3,6);
 assert.equal(fifth.complete,true);
 assert.equal(fifth.reward,MEMORY_REWARDS.slow);
 // Five misses end the game.
 const fail={cards:['A','B','C','A','B','C'],matched:[],attempts:0,active:true};
 for(let i=0;i<MEMORY_MAX_TRIES-1;i++)assert.equal(flipMemory(fail,1,2).failed,false);
 const out=flipMemory(fail,1,2);
 assert.equal(out.failed,true);
 assert.equal(out.complete,false);
 assert.equal(fail.active,false);
 assert.ok(flipMemory(fail,1,4).error);
 assert.ok(flipMemory({...win,active:true,cards:['A','B','C','A','B','C'],matched:[0]},1,2).error);
});

test('lucky nest: daily streak and seven-day doubling',()=>{
 assert.equal(nestStreak('2026-12-29',4,'2026-12-30','2026-12-29'),5);
 assert.equal(nestStreak('2026-12-28',4,'2026-12-30','2026-12-29'),1);
 assert.equal(nestStreak(undefined,0,'2026-12-30','2026-12-29'),1);
 assert.deepEqual(openNest(1,1,seq([0,0])),{kind:'berries',amount:10,doubled:false});
 assert.deepEqual(openNest(1,7,seq([0,0])),{kind:'berries',amount:20,doubled:true});
 assert.deepEqual(openNest(2,1,seq([40,0])),{kind:'xp',amount:20,doubled:false});
 assert.deepEqual(openNest(2,7,seq([40,0])),{kind:'xp',amount:40,doubled:true});
 assert.deepEqual(openNest(3,1,seq([70,2])),{kind:'item',item:'guardtonic',doubled:false});
 assert.ok(openNest(0,1).error);
 assert.ok(openNest(4,1).error);
});

test('speed quiz race places pay 30, 20 and 10 Berries',()=>{
 assert.equal(raceReward(1),30);
 assert.equal(raceReward(2),20);
 assert.equal(raceReward(3),10);
 assert.equal(raceReward(4),0);
});

test('slot tournament scores five spins and picks the highest total',()=>{
 let index=0;
 const payouts=[0,100,0,0,0,500,300,300,300,300];
 const scores=slotTourneyScores(['a','b'],()=>payouts[index++]);
 assert.equal(scores[0].spins.length,SLOT_TOURNEY_SPINS);
 assert.equal(scores[0].total,100);
 assert.equal(scores[1].total,1700);
 assert.equal(slotTourneyWinner(scores).id,'b');
 assert.equal(slotTourneyScores(['a'],()=>-5)[0].total,0);
});

test('arcade record saves wins per game and total Berry rewards',()=>{
 const a={whatsappName:'A',minigames:{}};
 assert.deepEqual(recordArcadeWin(a,'eggHunt',30),{game:'eggHunt',wins:1,totalWins:1,rewards:30});
 assert.deepEqual(recordArcadeWin(a,'race',20),{game:'race',wins:1,totalWins:2,rewards:50});
 assert.deepEqual(recordArcadeWin(a,'eggHunt',0),{game:'eggHunt',wins:2,totalWins:3,rewards:50});
 assert.equal(a.minigames.wins.eggHunt,2);
 assert.equal(a.minigames.wins.race,1);
 assert.equal(a.minigames.rewards,50);
 assert.equal(arcadeWins(a),3);
 assert.equal(arcadeWins({}),0);
 assert.equal(arcadeWins({minigames:{wins:{dice:2,memory:1}}}),3);
 assert.ok(recordArcadeWin(a,'unknown',10).error);
 const b={whatsappName:'B',minigames:{}};
 recordArcadeWin(b,'dice',100);recordArcadeWin(b,'dice',100);recordArcadeWin(b,'dice',100);
 const c={whatsappName:'C',minigames:{}};
 recordArcadeWin(c,'nest',500);
 const d={whatsappName:'D',minigames:{}};
 recordArcadeWin(d,'memory',60);recordArcadeWin(d,'memory',60);
 const idle={whatsappName:'Idle',minigames:{}};
 const rows=arcadeStandings({a,b,c,d,idle,ghost:null},10);
 assert.deepEqual(rows.map(row=>row.name),['B','A','D','C']);
 assert.equal(rows[0].wins,3);
 assert.equal(rows[0].rewards,300);
 assert.equal(rows[0].games.dice,3);
 assert.equal(rows[0].games.race,0);
 assert.equal(arcadeStandings({a,b,c,d},2).length,2);
});

test('new mini-game commands have aliases and unique shortcuts',()=>{
 const commands=[egghunt,guessdragon,dice,memory,nest,race,slottourney,arcadelb];
 for(const command of commands){
  assert.ok(command.name, 'command name missing');
  assert.ok(Array.isArray(command.aliases)&&command.aliases.length>0, command.name+' needs an alias');
  assert.ok(SHORTCUTS[command.name], command.name+' needs a shortcut');
 }
 const shortcuts=commands.map(command=>SHORTCUTS[command.name]);
 assert.equal(new Set(shortcuts).size,shortcuts.length);
 const names=new Set(commands.map(command=>command.name));
 for(const command of commands){
  for(const alias of [...command.aliases,SHORTCUTS[command.name]]){
   assert.equal(names.has(alias)&&alias!==command.name,false,alias+' collides with a command name');
  }
 }
});
