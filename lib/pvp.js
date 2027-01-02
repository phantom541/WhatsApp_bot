import {activeDragon,partyDragon,setBattleLead,hasHealthyPartyMember,effectiveDragonStats,leadCharmMultiplier} from './collection.js';
import {createBattleState,touchBattleState,finishBattleState} from './battle-state.js';
import {ensureMoves,spendMovePP,moveSlotLimit,applyMoveEffect} from './moves.js';
import {colossusMoves} from './colossus-moves.js';
import {damageEstimate,moveAccuracy} from './combat.js';
import {randomInt} from 'node:crypto';
import {awardXp,winXp,lossXp,xpNeeded,battleXpShare} from './progression.js';
import {creditCurrency} from './economy.js';
import {awardRiderXp} from './rider-progression.js';
import {recordQuest,recordMoveType} from './quests.js';
import {addBond,BOND_GAINS} from './bond.js';
import {recordReputation} from './reputation.js';
import {recordGuildEvent,coinMultiplierForPlayer} from './guild-progression.js';
export const PVP_INVITE_MS=180000;
export function pvpState(db){return db.pvpInvites ||= {}}
export function isPvpParticipant(battle,playerId){return Boolean(battle?.kind==='pvp'&&(battle.player===playerId||battle.opponent===playerId));}

// Put the player's selected healthy dragon into party slot 1 so PvP uses it.
function useSelectedLead(player){
 const selected=activeDragon(player)||player.dragons?.find(d=>d&&Number(d.hp)>0&&player.party?.some(id=>String(id)===String(d.id)));
 if(!selected)return null;
 const index=player.party.findIndex(id=>String(id)===String(selected.id));
 if(index>0){player.party.splice(index,1);player.party.unshift(selected.id);}
 return setBattleLead(player);
}

export function challenge(db,group,from,to,now=Date.now()){
 const w=db.worldEvents ||= {};w.battles ||= {};w.spawns ||= {};
 if(w.battles[group]||w.spawns[group])return {error:'A battle or spawn is already active in this group.'};
 const existing=pvpState(db)[group];
 if(existing&&existing.expiresAt>now)return {error:'Another PvP challenge is awaiting a response in this group.'};
 const p=db.players?.[from],q=db.players?.[to];
 if(!p||!q)return {error:'Both players must register.'};
 if(from===to)return {error:'You cannot challenge yourself.'};
 if(!activeDragon(p)||!activeDragon(q))return {error:'Both players need a healthy dragon in their party.'};
 pvpState(db)[group]={from,to,createdAt:now,expiresAt:now+PVP_INVITE_MS};
 return {ok:true};
}

export function accept(db,group,sender,now=Date.now()){
 const invite=pvpState(db)[group];
 if(!invite||invite.expiresAt<=now){delete pvpState(db)[group];return {error:'No active PvP invitation.'};}
 if(invite.to!==sender)return {error:'Only the challenged player may accept.'};
 const w=db.worldEvents ||= {};w.battles ||= {};w.spawns ||= {};
 if(w.battles[group]||w.spawns[group])return {error:'This group is busy.'};
 const a=db.players[invite.from],b=db.players[invite.to];
 if(!a||!b)return {error:'Both players must still be registered.'};
 const leadA=useSelectedLead(a),leadB=useSelectedLead(b);
 if(!leadA||!(Number(leadA.hp)>0)||!leadB||!(Number(leadB.hp)>0))return {error:'Both players must have a healthy dragon or Colossus in their party.'};
 setBattleLead(a);setBattleLead(b);
 w.battles[group]=createBattleState({kind:'pvp',player:invite.from,opponent:invite.to,turn:invite.from,now});
 delete pvpState(db)[group];
 return {ok:true,turn:invite.from};
}

export function pvpMove(db,group,sender,slot,now=Date.now()){
 const w=db.worldEvents,b=w?.battles?.[group];
 if(!b||b.kind!=='pvp')return {error:'No active PvP battle.'};
 if(b.pendingSwitch){
  if(b.pendingSwitch===sender)return {error:'Your dragon fainted. Choose a healthy party dragon with !battle switch <slot>.'};
  return {error:'Waiting for the other rider to switch their dragon.'};
 }
 if(b.turn!==sender)return {error:'It is not your turn.'};
 const defenderId=sender===b.player?b.opponent:b.player;
 const attacker=activeDragon(db.players[sender]),defender=activeDragon(db.players[defenderId]);
 if(!attacker||!defender){
  // A missing fighter only ends the duel when that side has no healthy party member left.
  if(!hasHealthyPartyMember(db.players[sender])||!hasHealthyPartyMember(db.players[defenderId])){
   finishBattleState(b,{now,reason:'no-healthy-team'});delete w.battles[group];
   return {finished:true,winner:attacker?sender:defenderId,reason:'One side has no healthy dragon.'};
  }
  if(!attacker)return {error:'Your active dragon is not ready. Choose a healthy party dragon with '+ '!battle switch <slot>.'};
  return {error:'Waiting for the other rider to switch their dragon.'};
 }
 ensureMoves(attacker);
 const moves=colossusMoves(attacker)||attacker.moves;
 const maxSlots=moveSlotLimit(attacker);
 if(!Number.isInteger(slot)||slot<1||slot>Math.min(maxSlots,moves?.length||0))return {error:'Choose move 1 to '+Math.min(maxSlots,moves?.length||0)+'.'};
 const move=moves[slot-1];
 if(!spendMovePP(move))return {error:'🔋 '+move.name+' is out of PP! Choose another move or rest to recover.'};
 recordMoveType(db.players[sender],move.type);
 const attackerStats=effectiveDragonStats(db.players[sender],attacker),defenderStats=effectiveDragonStats(db.players[defenderId],defender);
 const accuracy=moveAccuracy(attackerStats,defenderStats,move),hit=randomInt(100)<accuracy;
 const isStatus=Number(move.accuracy)===0||move.status===true;
 const damage=hit&&!isStatus?damageEstimate(attackerStats,defenderStats,move).damage:0;
 defender.hp=Math.max(0,defender.hp-damage);
 const statusEffect=isStatus?applyMoveEffect(db.players[sender],attacker,move):null;
 touchBattleState(b,now);
 const hasTeam=hasHealthyPartyMember(db.players[defenderId]);
 if(!hasTeam){
  finishBattleState(b,{now,reason:'victory'});delete w.battles[group];
  const winner=db.players[sender],loser=db.players[defenderId],winnerDragon=activeDragon(winner),loserDragon=defender;
  const winnerXp=Math.floor(500*leadCharmMultiplier(winner,winnerDragon,'wisdomcharm')),loserXp=Math.floor(100*leadCharmMultiplier(loser,loserDragon,'wisdomcharm'));
  let winnerLevels=[],loserLevels=[];
  if(winnerDragon)winnerLevels=awardXp(winnerDragon,battleXpShare(winnerXp));
  if(loserDragon)loserLevels=awardXp(loserDragon,battleXpShare(loserXp));
  const winnerRiderXp=awardRiderXp(winner,winnerXp),loserRiderXp=awardRiderXp(loser,loserXp);
  const pvpCoins=winner?Math.floor(1000*coinMultiplierForPlayer(db,winner)):1000;
  if(winner){const credited=creditCurrency(winner,pvpCoins);if(credited.error)throw new Error(credited.error);winner.pvpWins=(Number(winner.pvpWins)||0)+1;recordQuest(winner,'win');if(winnerDragon&&Number(winnerDragon.maxHp)>0&&Number(winnerDragon.hp)/Number(winnerDragon.maxHp)>=0.5)recordQuest(winner,'strongwin');}
  const bond=winnerDragon?addBond(winnerDragon,BOND_GAINS.pvp):null;
  const reputation=winner?recordReputation(winner,'pvpWin'):[];
  const guildEvent=winner?recordGuildEvent(db,sender,'pvpWin',1,now):null;
  return {finished:true,winner:sender,next:defenderId,bond,reputation,guildEvent,attackerDragon:attacker.species,defenderDragon:loserDragon?.species||defender.species,defenderHp:0,defenderMaxHp:defender.maxHp||0,damage,move:move.name,miss:!hit,reward:{coins:pvpCoins,xp:winnerXp},
   winnerDragonName:winnerDragon?.species||attacker.species,winnerDragonLevel:winnerDragon?.level,winnerDragonLevels:winnerLevels,
   winnerDragonXp:winnerDragon?.xp,winnerDragonXpGain:winnerDragon?battleXpShare(winnerXp):0,winnerDragonTotalXp:winnerDragon?.totalXp,winnerDragonXpToNext:winnerDragon?Math.max(0,xpNeeded(winnerDragon.level)-winnerDragon.xp):0,
   loserDragonLevel:loserDragon?.level,loserDragonLevels:loserLevels,loserDragonXp:loserDragon?.xp,loserDragonXpGain:loserDragon?battleXpShare(loserXp):0,winnerRiderXp,loserRiderXp};
 }
 b.turn=defenderId;
 const needsSwap=defender.hp===0;
 if(needsSwap)b.pendingSwitch=defenderId;
 const nextDragon=needsSwap?null:activeDragon(db.players[defenderId]);
 return {damage,move:move.name,description:move.description||'',statusEffect:statusEffect||undefined,miss:!hit,accuracy,ppRemaining:move.pp,maxSlots,
  attackerDragon:attacker.species,attackerHp:attacker.hp,attackerMaxHp:attacker.maxHp,
  defenderHp:needsSwap?0:(nextDragon?.hp??0),defenderMaxHp:needsSwap?(defender.maxHp||0):(nextDragon?.maxHp??0),
  defenderDragon:defender.species,next:defenderId,needsSwap};
}

export function cancelPvp(db,group,sender){
 const b=db.worldEvents?.battles?.[group];
 if(b?.kind==='pvp'&&[b.player,b.opponent].includes(sender)){if(b.tournament)return false;finishBattleState(b,{reason:'cancelled'});delete db.worldEvents.battles[group];return true;}
 const invite=pvpState(db)[group];
 if(invite&&[invite.from,invite.to].includes(sender)){delete pvpState(db)[group];return true;}
 return false;
}

export function decline(db,group,sender,now=Date.now()){
 const invite=pvpState(db)[group];
 if(!invite||invite.expiresAt<=now){delete pvpState(db)[group];return {error:'No active PvP invitation.'};}
 if(invite.to!==sender)return {error:'Only the challenged player may decline.'};
 delete pvpState(db)[group];return {ok:true};
}

export function expireInvites(db,now=Date.now()){
 const events=[];
 for(const [group,invite] of Object.entries(pvpState(db))){
  if(invite.expiresAt<=now){delete db.pvpInvites[group];events.push({group,text:'⌛ PvP challenge cancelled: the challenged rider did not reply in time.'});}
 }
 return events;
}
