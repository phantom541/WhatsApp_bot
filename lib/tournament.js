import {randomInt,randomUUID} from 'node:crypto';
import {activeDragon,partyDragon,setBattleLead,hasHealthyPartyMember} from './collection.js';
import {createBattleState,finishBattleState} from './battle-state.js';
import {world} from './world-events.js';
import {creditCurrency} from './economy.js';
import {recordReputation} from './reputation.js';
import {recordGuildEvent} from './guild-progression.js';

export const TOURNAMENT_SIGNUP_MS=300000;
export const TOURNAMENT_MAX=8;
export const TOURNAMENT_PRIZE=5000;

export function tournaments(db){return db.tournaments||= {}}

export function getTournament(db,group,now=Date.now()){
 const t=tournaments(db)[group];
 if(!t)return null;
 if(t.status==='open'&&t.expiresAt<=now){t.status='expired';t.closedAt=now;}
 return t;
}

export function startTournament(db,group,host,now=Date.now()){
 const existing=getTournament(db,group,now);
 if(existing&&['open','running'].includes(existing.status))return {error:'A tournament is already open in this group.'};
 const w=world(db);
 if(w.spawns[group]||w.battles[group])return {error:'A battle or spawn is active in this group. Finish it first.'};
 const t={id:randomUUID(),host,status:'open',players:[],createdAt:now,expiresAt:now+TOURNAMENT_SIGNUP_MS,round:0,rounds:[],champion:null};
 tournaments(db)[group]=t;
 return {ok:true,tournament:t};
}

export function joinTournament(db,group,sender,now=Date.now()){
 const t=getTournament(db,group,now);
 if(!t||t.status!=='open'||t.expiresAt<=now)return {error:'No open tournament. Staff can start one with !tournament start.'};
 if(t.players.includes(sender))return {error:'You already joined this tournament.'};
 if(t.players.length>=TOURNAMENT_MAX)return {error:'The tournament is full (8 riders).'};
 const p=db.players?.[sender];
 if(!p)return {error:'Register first.'};
 const dragon=activeDragon(p);
 if(!dragon)return {error:'You need a healthy dragon in your party to join.'};
 t.players.push(sender);
 return {ok:true,count:t.players.length,player:p.whatsappName||p.username||sender.split('@')[0],expiresAt:t.expiresAt};
}

function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function pairRound(players){const matches=[];for(let i=0;i<players.length;i+=2){const a=players[i],b=players[i+1]??null;matches.push({a,b,winner:b?null:a});}return matches;}

// Make sure a rider's party slot 1 holds a healthy fighter for the duel.
function prepareLead(db,jid){
 const p=db.players?.[jid];
 if(!p)return false;
 if(setBattleLead(p))return true;
 for(let slot=1;slot<=6;slot++){
  const d=partyDragon(p,slot);
  if(d&&Number(d.hp)>0){const [id]=p.party.splice(slot-1,1);p.party.unshift(id);return Boolean(setBattleLead(p));}
 }
 return false;
}

export function nextTournamentMatch(db,group,t,now=Date.now()){
 const w=world(db);
 for(let guard=0;guard<32;guard++){
  if(t.status!=='running')return {done:true,tournament:t};
  const round=t.rounds[t.round]||[];
  const pending=round.find(m=>m.b&&!m.winner);
  if(!pending){
   const winners=round.map(m=>m.winner).filter(Boolean);
   if(winners.length<=1){
    t.status='finished';t.champion=winners[0]||null;t.finishedAt=now;
    if(w.battles[group]?.tournament){finishBattleState(w.battles[group],{now,reason:'tournament-finished'});delete w.battles[group];}
    if(t.champion){
     const p=db.players?.[t.champion];
     let paid=0;
     if(p){
      const credited=creditCurrency(p,TOURNAMENT_PRIZE);
      paid=credited.error?0:TOURNAMENT_PRIZE;
      p.tournamentWins=(Number(p.tournamentWins)||0)+1;
      recordReputation(p,'tournamentWin');
      recordGuildEvent(db,t.champion,'tournamentWin',1,now);
     }
     return {champion:t.champion,prize:paid,tournament:t};
    }
    return {done:true,tournament:t};
   }
   t.rounds.push(pairRound(winners));t.round++;continue;
  }
  // A missing rider or a rider with no healthy dragon gives a walkover.
  const okA=prepareLead(db,pending.a),okB=prepareLead(db,pending.b);
  if(!okA||!okB){pending.winner=!okB?pending.a:pending.b;continue;}
  if(w.battles[group])return {error:'This group is busy with another battle. Use !tournament begin again when it ends.'};
  w.battles[group]=createBattleState({kind:'pvp',player:pending.a,opponent:pending.b,turn:pending.a,tournament:true,now});
  return {match:{a:pending.a,b:pending.b},tournament:t,round:t.round};
 }
 return {error:'Tournament bracket could not advance.'};
}

export function beginTournament(db,group,now=Date.now()){
 const t=getTournament(db,group,now);
 if(!t)return {error:'No tournament in this group.'};
 if(t.status!=='open')return {error:'This tournament has already started.'};
 const alive=t.players.filter(id=>{const p=db.players?.[id];return p&&hasHealthyPartyMember(p);});
 if(alive.length<2)return {error:'At least 2 riders with healthy party dragons must join before the tournament can begin.'};
 t.players=alive;t.status='running';t.round=0;t.rounds=[pairRound(shuffle(alive))];
 return nextTournamentMatch(db,group,t,now);
}

export function recordTournamentWin(db,group,winner,now=Date.now()){
 const t=tournaments(db)[group];
 if(!t||t.status!=='running'||!winner)return null;
 const round=t.rounds[t.round]||[];
 const match=round.find(m=>m.b&&!m.winner&&(m.a===winner||m.b===winner));
 if(!match)return null;
 match.winner=winner;
 return nextTournamentMatch(db,group,t,now);
}

export function cancelTournament(db,group,now=Date.now()){
 const t=tournaments(db)[group];
 if(!t||!['open','running'].includes(t.status))return false;
 t.status='cancelled';t.closedAt=now;
 const w=world(db);
 if(w.battles[group]?.tournament){finishBattleState(w.battles[group],{now,reason:'tournament-cancelled'});delete w.battles[group];}
 return true;
}

export function tournamentUpdateText(outcome,prefix='!'){
 if(!outcome)return [];
 if(outcome.error)return ['⚠️ '+outcome.error];
 if(outcome.champion){
  const name='@'+String(outcome.champion).split('@')[0];
  return ['🏆 *TOURNAMENT CHAMPION:* '+name,'🪙 Prize: +'+(outcome.prize||0)+' Berries','🎖️ A new tournament winner is recorded.','_Start a new event with '+prefix+'tournament start._'];
 }
 if(outcome.match){
  const a='@'+String(outcome.match.a).split('@')[0],b='@'+String(outcome.match.b).split('@')[0];
  return ['🥊 *TOURNAMENT MATCH:* '+a+' vs '+b,'⚔️ A PvP duel has started! Use '+prefix+'battle fight, then '+prefix+'battlefight <1-6> on your turn.'];
 }
 return [];
}