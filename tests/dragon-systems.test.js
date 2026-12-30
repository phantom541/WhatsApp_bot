import test from 'node:test';
import assert from 'node:assert/strict';
import {speciesMoves,moveLearnSchedule,ensureMoves,moveSlotLimit} from '../lib/moves.js';
import {COLOSSUS_MOVES,COLOSSUS_MOVES as ALL_COLOSSSUS,isColossusEntity,colossusMoves} from '../lib/colossus-moves.js';
import {createColossus} from '../lib/colossi.js';
import {recordColossusDefeat,grantSeaEye,formatEyeBoost,linkedBeastOf} from '../lib/sea-eyes.js';
import {challenge,accept,pvpMove} from '../lib/pvp.js';
import {world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {settleSpin} from '../commands/slot.js';
import {githubWriteFile,githubEditFile,githubReplaceFile,githubDeleteFile,githubReadFile} from '../lib/github-code.js';
import {evalAccess} from '../commands/eval.js';

test('every dragon and Colossus move has a non-empty description',()=>{
 for(const dragonClass of ['strike','stoker','boulder','mystery','tidal','sharp','tracker']){
  for(const move of speciesMoves({species:'Description Audit',dragonClass,level:40,powerTier:3})){
   assert.ok(typeof move.description==='string'&&move.description.length>10,move.name);
  }
 }
 for(const moves of Object.values(COLOSSUS_MOVES))for(const move of moves)assert.ok(move.description&&move.description.length>10,move.name);
 for(let i=0;i<7;i++){
  const beast=createColossus(i);ensureMoves(beast);
  assert.ok(beast.moves.every(move=>move.description&&move.description.length>10),beast.species);
 }
});

test('Night Fury learns Plasma Blast at level 60 with 250 power and 100 accuracy',()=>{
 const dragon={species:'Night Fury',dragonClass:'strike',level:60,powerTier:5};
 const blast=speciesMoves(dragon).find(move=>move.name==='Plasma Blast');
 assert.equal(blast.power,250);
 assert.equal(blast.accuracy,100);
 assert.ok(blast.description);
 const schedule=moveLearnSchedule(dragon);
 assert.equal(schedule.find(entry=>entry.name==='Plasma Blast').level,60);
});

test('different dragon species learn moves at different levels',()=>{
 const a=moveLearnSchedule({species:'Night Fury',dragonClass:'strike',powerTier:5});
 const b=moveLearnSchedule({species:'Gronckle',dragonClass:'boulder',powerTier:2});
 assert.notDeepEqual(a.map(x=>[x.name,x.level]),b.map(x=>[x.name,x.level]));
});

test('dragons use four slots and Colossal Beasts use six',()=>{
 const dragon={species:'Night Fury',dragonClass:'strike',level:20};
 const beast=createColossus(0);
 ensureMoves(dragon);ensureMoves(beast);
 assert.equal(isColossusEntity(dragon),false);
 assert.equal(isColossusEntity(beast),true);
 assert.equal(moveSlotLimit(dragon),4);
 assert.equal(moveSlotLimit(beast),6);
 assert.equal(dragon.moves.length,4);
 assert.equal(beast.moves.length,6);
});

test('earning a Sea Eye boosts its linked owned Colossus and reports the stats',()=>{
 const beast=createColossus(0);
 const player={seaEyes:[],beastEarnedEyes:[],colossalBeastsDefeated:[],dragons:[beast]};
 const before={maxHp:beast.maxHp,attack:beast.attack,defense:beast.defense,speed:beast.speed};
 const result=recordColossusDefeat(player,{colossusId:'lycagon'});
 assert.equal(result.awarded[0].id,'vapir');
 assert.ok(result.eyeBoost);
 assert.equal(result.eyeBoost.beast,beast.species);
 assert.equal(beast.maxHp,before.maxHp+Math.round(before.maxHp*0.1));
 assert.equal(beast.attack,before.attack+Math.round(before.attack*0.1));
 assert.ok(formatEyeBoost(result.eyeBoost).includes('SEA EYE BLESSING'));
 assert.ok(formatEyeBoost(result.eyeBoost).includes('Attack'));
 // The same Eye cannot boost the beast twice.
 const again=grantSeaEye({...player,seaEyes:player.seaEyes},'vapir');
 assert.ok(again.error);
 assert.equal(linkedBeastOf(player,{beastId:'lycagon',beastName:'Lycagon the Nightslayer'}),beast);
});

test('PvP accept uses the player selected active dragon even if it is not in slot one',()=>{
 const make=id=>({id,species:'Night Fury',dragonClass:'Strike',hp:150,maxHp:150,attack:30,defense:12,speed:30,level:10});
 const a1=make('a1'),a2=make('a2'),b1=make('b1'),b2=make('b2');
 const db={players:{
  a:{dragons:[a1,a2],party:['a1','a2'],activeDragonId:'a2'},
  b:{dragons:[b1,b2],party:['b1','b2'],activeDragonId:'b2'}
 }};
 challenge(db,'g@g.us','a','b',1000);
 assert.equal(accept(db,'g@g.us','b',1001).ok,true);
 assert.equal(activeDragon(db.players.a).id,'a2');
 assert.equal(activeDragon(db.players.b).id,'b2');
 assert.equal(db.players.a.party[0],'a2');
 assert.equal(db.players.b.party[0],'b2');
 const move=pvpMove(db,'g@g.us','a',1,1002);
 assert.equal(move.error,undefined);
 assert.ok(move.description&&move.description.length>10);
 assert.equal(move.maxSlots,4);
 assert.equal(world(db).battles['g@g.us'].turn,'b');
});

test('slot results report correct payout, net and outcome',()=>{
 const cherries=[...Array(9)].map((_,i)=>i<3?'🍒':i<6?'🍋':'🍇');
 const push=settleSpin(cherries,100);
 assert.equal(push.payout,100);
 assert.equal(push.net,0);
 assert.equal(push.outcome,'PUSH');
 const money=[...Array(9)].map((_,i)=>i<3?'💰':i<6?'🍋':'🍇');
 const win=settleSpin(money,100);
 assert.equal(win.payout,500);
 assert.equal(win.net,400);
 assert.equal(win.outcome,'WIN');
 const none=[...Array(9)].map(()=>'🍋');
 const loss=settleSpin(none,100);
 assert.equal(loss.payout,0);
 assert.equal(loss.net,-100);
 assert.equal(loss.outcome,'LOSS');
});

test('eval access accepts Creator, Owners and explicitly granted numbers only',()=>{
 assert.equal(evalAccess.hasEvalAccess({players:{},evalAllowed:['26770000123']},'26770000123'),true);
 assert.equal(evalAccess.hasEvalAccess({players:{},evalAllowed:[]},'26770000456'),false);
});

test('GitHub eval helpers create, rewrite, edit, replace and delete files',async()=>{
 const oldEnv={token:process.env.GITHUB_TOKEN,repo:process.env.GITHUB_REPOSITORY,branch:process.env.GITHUB_BRANCH};
 const oldFetch=globalThis.fetch;
 process.env.GITHUB_TOKEN='test-token';
 process.env.GITHUB_REPOSITORY='phantom541/WhatsApp_bot';
 process.env.GITHUB_BRANCH='main';
 const files=new Map();let commit=0;
 globalThis.fetch=async(url,options={})=>{
  const path=decodeURIComponent(String(url).split('/contents/')[1].split('?')[0]);
  const method=options.method||'GET';
  if(method==='GET'){
   if(!files.has(path))return {ok:false,status:404,json:async()=>({}),text:async()=>'Not Found'};
   const entry=files.get(path);
   return {ok:true,status:200,json:async()=>({sha:entry.sha,content:Buffer.from(entry.content,'utf8').toString('base64').replace(/(.{60})/g,'$1\n')})};
  }
  const body=JSON.parse(options.body);
  if(method==='PUT'){
   if(files.has(path)&&body.sha!==files.get(path).sha)return {ok:false,status:409,json:async()=>({}),text:async()=>'Conflict'};
   const sha='sha'+(++commit);
   files.set(path,{sha,content:Buffer.from(body.content,'base64').toString('utf8')});
   return {ok:true,status:200,json:async()=>({commit:{sha}}),text:async()=>''};
  }
  if(method==='DELETE'){
   files.delete(path);
   const sha='sha'+(++commit);
   return {ok:true,status:200,json:async()=>({commit:{sha}}),text:async()=>''};
  }
  return {ok:false,status:405,json:async()=>({}),text:async()=>'Method not allowed'};
 };
 try{
  assert.match(await githubWriteFile('lib/demo.js','export const value = 1;\n','Create demo'),/Committed to GitHub/);
  assert.match(await githubEditFile('lib/demo.js','value = 1','value = 2','Edit demo'),/Edited GitHub/);
  assert.equal((await githubReadFile('lib/demo.js')).source,'export const value = 2;\n');
  assert.match(await githubReplaceFile('lib/demo.js','// replaced\n','Rewrite demo'),/Committed to GitHub/);
  assert.equal((await githubReadFile('lib/demo.js')).source,'// replaced\n');
  assert.match(await githubDeleteFile('lib/demo.js','Remove demo'),/Deleted GitHub/);
  assert.equal(await githubReadFile('lib/demo.js',{allowMissing:true}),null);
  await assert.rejects(()=>githubWriteFile('../escape.js','x'),/Invalid repository path/);
 }finally{
  globalThis.fetch=oldFetch;
  if(oldEnv.token===undefined)delete process.env.GITHUB_TOKEN;else process.env.GITHUB_TOKEN=oldEnv.token;
  if(oldEnv.repo===undefined)delete process.env.GITHUB_REPOSITORY;else process.env.GITHUB_REPOSITORY=oldEnv.repo;
  if(oldEnv.branch===undefined)delete process.env.GITHUB_BRANCH;else process.env.GITHUB_BRANCH=oldEnv.branch;
 }
});
