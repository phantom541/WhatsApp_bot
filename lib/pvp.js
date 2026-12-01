import {activeDragon} from './collection.js';
import {ensureMoves} from './moves.js';
import {damageEstimate,moveAccuracy} from './combat.js';
import {randomInt} from 'node:crypto';
export const PVP_INVITE_MS=180000;
export function pvpState(db){return db.pvpInvites ||= {}}
export function challenge(db,group,from,to,now=Date.now()){const w=db.worldEvents ||= {};w.battles ||= {};w.spawns ||= {};if(w.battles[group]||w.spawns[group])return {error:'A battle or spawn is already active in this group.'};const existing=pvpState(db)[group];if(existing&&existing.expiresAt>now)return {error:'Another PvP challenge is awaiting a response in this group.'};const p=db.players?.[from],q=db.players?.[to];if(!p||!q)return {error:'Both players must register.'};if(from===to)return {error:'You cannot challenge yourself.'};if(!activeDragon(p)||!activeDragon(q))return {error:'Both players need a healthy party dragon.'};pvpState(db)[group]={from,to,createdAt:now,expiresAt:now+PVP_INVITE_MS};return {ok:true}}
export function accept(db,group,sender,now=Date.now()){const invite=pvpState(db)[group];if(!invite||invite.expiresAt<=now){delete pvpState(db)[group];return {error:'No active PvP invitation.'}}if(invite.to!==sender)return {error:'Only the challenged player may accept.'};const w=db.worldEvents ||= {};w.battles ||= {};w.spawns ||= {};if(w.battles[group]||w.spawns[group])return {error:'This group is busy.'};const a=db.players[invite.from],b=db.players[invite.to];if(!activeDragon(a)||!activeDragon(b))return {error:'Both players need healthy dragons.'};w.battles[group]={kind:'pvp',player:invite.from,opponent:invite.to,turn:invite.from,lastActionAt:now};delete pvpState(db)[group];return {ok:true,turn:invite.from}}
export function pvpMove(db,group,sender,slot,now=Date.now()){const w=db.worldEvents,b=w?.battles?.[group];if(!b||b.kind!=='pvp')return {error:'No active PvP battle.'};if(b.turn!==sender)return {error:'It is not your turn.'};if(!Number.isInteger(slot)||slot<1||slot>4)return {error:'Choose move 1 to 4.'};const defenderId=sender===b.player?b.opponent:b.player,attacker=activeDragon(db.players[sender]),defender=activeDragon(db.players[defenderId]);if(!attacker||!defender){delete w.battles[group];return {finished:true,winner:attacker?sender:defenderId,reason:'One side has no healthy dragon.'}}ensureMoves(attacker);const move=attacker.moves[slot-1],hit=randomInt(100)<moveAccuracy(attacker,defender,move),damage=hit?damageEstimate(attacker,defender,move).damage:0;defender.hp=Math.max(0,defender.hp-damage);b.lastActionAt=now;const hasTeam=!!activeDragon(db.players[defenderId]);if(!hasTeam){
 const winnerGuild=db.players?.[sender]?.guildId,loserGuild=db.players?.[defenderId]?.guildId;
 if(winnerGuild&&loserGuild&&winnerGuild!==loserGuild){
  for(const war of Object.values(db.guildWars||{})){
   if(war.status==='active'&&[war.challenger,war.defender].includes(winnerGuild)&&[war.challenger,war.defender].includes(loserGuild)){
    war.scores ||= {[war.challenger]:0,[war.defender]:0};
    war.scores[winnerGuild]=(war.scores[winnerGuild]||0)+1;
    war.lastPointAt=new Date(now).toISOString();
    const guild=db.guilds?.[winnerGuild];
    if(guild){guild.missions ||= {date:new Date(now).toISOString().slice(0,10)};if(guild.missions.date!==new Date(now).toISOString().slice(0,10))guild.missions={date:new Date(now).toISOString().slice(0,10)};guild.missions.wins=(guild.missions.wins||0)+1;}
   }
  }
 }
 delete w.battles[group];return {finished:true,winner:sender,damage,move:move.name,miss:!hit}
}b.turn=defenderId;return {damage,move:move.name,miss:!hit,defenderHp:defender.hp,next:defenderId,needsSwap:defender.hp===0}}
export function cancelPvp(db,group,sender){const b=db.worldEvents?.battles?.[group];if(b?.kind==='pvp'&&[b.player,b.opponent].includes(sender)){delete db.worldEvents.battles[group];return true}const invite=pvpState(db)[group];if(invite&&[invite.from,invite.to].includes(sender)){delete pvpState(db)[group];return true}return false}

export function decline(db,group,sender,now=Date.now()){const invite=pvpState(db)[group];if(!invite||invite.expiresAt<=now){delete pvpState(db)[group];return {error:'No active PvP invitation.'}}if(invite.to!==sender)return {error:'Only the challenged player may decline.'};delete pvpState(db)[group];return {ok:true}}
export function expireInvites(db,now=Date.now()){const events=[];for(const [group,invite] of Object.entries(pvpState(db))){if(invite.expiresAt<=now){delete db.pvpInvites[group];events.push({group,text:'⌛ PvP challenge cancelled: the challenged player did not respond within 3 minutes.'})}}return events}
