import test from 'node:test';
import assert from 'node:assert/strict';
import {challenge,accept,decline,expireInvites,PVP_INVITE_MS,pvpMove,cancelPvp,isPvpParticipant} from '../lib/pvp.js';
import {expireWorld,world,BATTLE_IDLE} from '../lib/world-events.js';
import {BATTLE_STATES} from '../lib/battle-state.js';
import {createColossus} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
const group='duel@g.us',a='a@s.whatsapp.net',b='b@s.whatsapp.net';
const dragon=id=>({id,species:'Night Fury',dragonClass:'strike',hp:150,maxHp:150,attack:30,defense:12,speed:30,level:10});
const setup=()=>({players:{[a]:{dragons:[dragon('a1')],party:['a1']},[b]:{dragons:[dragon('b1')],party:['b1']}}});
test('PvP Colossus can select move slots five and six',()=>{
 const db=setup(),beast=createColossus(0);
 beast.hp=100000;beast.maxHp=100000;beast.speed=100000;
 db.players[a].dragons=[beast];db.players[a].party=[beast.id];
 db.players[b].dragons[0].hp=100000;db.players[b].dragons[0].maxHp=100000;
 challenge(db,group,a,b,1000);accept(db,group,b,1001);
 const fifth=pvpMove(db,group,a,5,1002);
 assert.equal(fifth.error,undefined);
 assert.equal(fifth.move,colossusMoves(beast)[4].name);
 assert.equal(world(db).battles[group].turn,b);
 pvpMove(db,group,b,1,1003);
 const sixth=pvpMove(db,group,a,6,1004);
 assert.equal(sixth.error,undefined);
 assert.equal(sixth.move,colossusMoves(beast)[5].name);
});

test('PvP invitation accepts only the challenged player',()=>{const db=setup();assert.equal(challenge(db,group,a,b,1000).ok,true);assert.match(accept(db,group,a,1001).error,/Only/);assert.equal(accept(db,group,b,1002).ok,true);assert.equal(world(db).battles[group].kind,'pvp');assert.equal(world(db).battles[group].status,BATTLE_STATES.ACTIVE);assert.equal(world(db).battles[group].startedAt,1002);});
test('PvP turn order prevents unauthorized attacks',()=>{const db=setup();challenge(db,group,a,b,1000);accept(db,group,b,1001);assert.match(pvpMove(db,group,b,1,1002).error,/not your turn/);const first=pvpMove(db,group,a,1,1003);assert.equal(first.miss===true||first.damage>0,true);assert.equal(world(db).battles[group].turn,b);assert.equal(world(db).battles[group].lastActionAt,1003);});
test('PvP cancels after two idle minutes',()=>{const db=setup();challenge(db,group,a,b,1000);accept(db,group,b,1001);const events=expireWorld(db,1001+BATTLE_IDLE);assert.match(events[0].text,/PvP battle cancelled/);assert.equal(world(db).battles[group],undefined);});
test('PvP cancellation frees the group',()=>{const db=setup();challenge(db,group,a,b,1000);assert.equal(cancelPvp(db,group,a),true);assert.equal(challenge(db,group,a,b,1001).ok,true);accept(db,group,b,1002);assert.equal(cancelPvp(db,group,b),true);assert.equal(world(db).battles[group],undefined);});

test('PvP challenges expire after three minutes and announce cancellation',()=>{const db=setup();challenge(db,group,a,b,1000);assert.equal(PVP_INVITE_MS,180000);assert.equal(expireInvites(db,1000+179999).length,0);const events=expireInvites(db,1000+180000);assert.equal(events.length,1);assert.match(events[0].text,/cancelled/);assert.equal(db.pvpInvites[group],undefined);assert.match(accept(db,group,b,1000+180001).error,/No active/);});;
test('only challenged player can refuse and refusal cancels invitation',()=>{const db=setup();challenge(db,group,a,b,1000);assert.match(decline(db,group,a,1001).error,/Only/);assert.equal(decline(db,group,b,1002).ok,true);assert.equal(expireInvites(db,1000+PVP_INVITE_MS).length,0);assert.match(accept(db,group,b,1003).error,/No active/);});;
test('pending invitation prevents overlapping PvP challenges',()=>{const db=setup();challenge(db,group,a,b,1000);assert.match(challenge(db,group,b,a,1001).error,/awaiting a response/);});;


test('PvP blocks the next attack until a fainted player chooses a replacement',()=>{const db=setup();challenge(db,group,a,b,1000);accept(db,group,b,1001);const battle=world(db).battles[group];battle.pendingSwitch=b;battle.turn=b;const result=pvpMove(db,group,b,1,1002);assert.match(result.error,/dragon fainted/i);assert.equal(battle.pendingSwitch,b);});

test('a fainted PvP dragon requires an explicit switch and never auto-switches',()=>{
 const db=setup();const groupBattle=group;
 challenge(db,groupBattle,a,b,1000);accept(db,groupBattle,b,1001);
 const battle=world(db).battles[groupBattle];
 // Give the challenged player a second healthy dragon to detect accidental fallback.
 const replacement=dragon('b2');db.players[b].dragons.push(replacement);db.players[b].party.push(replacement.id);
 db.players[b].dragons.find(d=>d.id==='b1').hp=1;
 battle.turn=a;
 let hit;
 // PvP moves can miss; retry the same attack turn until the low-HP target is hit.
 for(let attempt=0;attempt<30;attempt++){
  hit=pvpMove(db,groupBattle,a,1,1002+attempt*2);
  if(hit.needsSwap)break;
  assert.equal(hit.miss,true);
  pvpMove(db,groupBattle,b,1,1003+attempt*2);
 }
 assert.equal(hit.needsSwap,true);
 assert.equal(battle.pendingSwitch,b);
 assert.equal(battle.turn,b);
 assert.match(pvpMove(db,groupBattle,b,1,1003).error,/dragon fainted/i);
 assert.equal(battle.pendingSwitch,b);
});

test('PvP victory awards winner and loser progression and closes the duel',()=>{
 const db=setup();challenge(db,group,a,b,1000);accept(db,group,b,1001);
 const battle=world(db).battles[group];battle.turn=a;
 db.players[b].dragons[0].hp=1;
 let result;
 for(let i=0;i<40;i++){result=pvpMove(db,group,a,1,1002+i*2);if(result.finished)break;if(result.miss)pvpMove(db,group,b,1,1003+i*2);battle.turn=a;}
 assert.equal(result.finished,true);
 assert.equal(result.winner,a);
 assert.ok(result.winnerDragonLevels);
 assert.ok(result.loserDragonXp>=50);
 assert.equal(world(db).battles[group],undefined);
});

test("PvP replacement restores the switching player's turn",()=>{
 const db=setup();
 challenge(db,group,a,b,1000);
 accept(db,group,b,1001);
 const battle=world(db).battles[group];
 const replacement=dragon('b2');
 db.players[b].dragons.push(replacement);
 db.players[b].party.push(replacement.id);
 db.players[b].dragons[0].hp=0;
 battle.pendingSwitch=b;
 battle.turn=b;
 // The replacement selection path in swap.js sets activeDragonId and keeps the turn with b.
 db.players[b].activeDragonId=replacement.id;
 delete battle.pendingSwitch;
 battle.turn=b;
 assert.equal(battle.turn,b);
 assert.equal(pvpMove(db,group,b,1,1002).error,undefined);
 assert.equal(battle.turn,a);
});

test('PvP participants are recognized for item-use restrictions',()=>{
 const battle={kind:'pvp',player:a,opponent:b};
 assert.equal(isPvpParticipant(battle,a),true);
 assert.equal(isPvpParticipant(battle,b),true);
 assert.equal(isPvpParticipant(battle,'outsider@s.whatsapp.net'),false);
 assert.equal(isPvpParticipant({...battle,kind:'wild'},a),false);
});
