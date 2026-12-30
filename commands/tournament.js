import {updateDatabase,readDatabase} from '../lib/database.js';
import {groupId} from '../lib/world-events.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {card} from '../lib/theme.js';
import {getTournament,startTournament,joinTournament,beginTournament,nextTournamentMatch,cancelTournament,tournamentUpdateText,TOURNAMENT_PRIZE,TOURNAMENT_MAX} from '../lib/tournament.js';

const nameOf=(db,jid)=>{const p=db.players?.[jid];return p?.whatsappName||p?.username||String(jid||'').split('@')[0];};
const tagOf=jid=>'@'+String(jid||'').split('@')[0];

function guide(prefix){
 return card('TOURNAMENT',[
  '🏆 Short group bracket event for 2 to '+TOURNAMENT_MAX+' riders.',
  '1️⃣ Staff opens it: '+prefix+'tournament start',
  '2️⃣ Riders join: '+prefix+'tournament join',
  '3️⃣ Host or staff begins: '+prefix+'tournament begin',
  '⚔️ Matches use the PvP battle system.',
  '🪙 Champion prize: '+TOURNAMENT_PRIZE.toLocaleString('en-US')+' Berries.',
  '📊 Status: '+prefix+'tournament status',
  '🏳️ Cancel: '+prefix+'tournament cancel'
 ]);
}

function bracketLines(t,db){
 const round=t.rounds?.[t.round]||[];
 const lines=['📊 *Round '+(t.round+1)+'*'];
 for(const m of round){
  const a=nameOf(db,m.a),b=m.b?nameOf(db,m.b):'BYE';
  lines.push('• '+a+' vs '+b+(m.winner?' → winner: '+nameOf(db,m.winner):''));
 }
 if(t.champion)lines.push('', '🏆 Champion: '+nameOf(db,t.champion));
 return lines;
}

export default {
 name:'tournament',
 aliases:['tourney'],
 description:'Run a short group tournament bracket with Berries for the champion',
 async execute({sender,reply,args,prefix,phone,message,sock}){
  const group=groupId(message?.key?.remoteJid),action=(args[0]||'status').toLowerCase();
  if(!group)return reply('⚔️ Tournaments run in WhatsApp groups only.');
  if(action==='join'){
   const r=await updateDatabase(db=>joinTournament(db,group,sender));
   if(r.error)return reply('🏆 '+r.error);
   return reply('🏆 *TOURNAMENT JOINED*\n👤 Rider: '+r.player+'\n🧮 Riders: '+r.count+' / '+TOURNAMENT_MAX+'\n⏳ Waiting for the host to begin with '+prefix+'tournament begin.');
  }
  if(action==='start'){
   const r=await updateDatabase(db=>{
    if(roleRank(roleOf(db,phone))<1)return {error:'⛔ Staff access is required to start a tournament.'};
    return startTournament(db,group,sender);
   });
   if(r.error)return reply('🏆 '+r.error);
   return reply('🏆 *TOURNAMENT OPEN* 🏆\n\n📜 Sign up for 5 minutes.\n➤ Join: '+prefix+'tournament join\n➤ Begin: '+prefix+'tournament begin\n🪙 Champion prize: '+TOURNAMENT_PRIZE.toLocaleString('en-US')+' Berries\n👥 Limit: '+TOURNAMENT_MAX+' riders.');
  }
  if(action==='begin'||action==='next'){
   const r=await updateDatabase(db=>{
    const t=getTournament(db,group);
    if(!t)return {error:'No tournament in this group.'};
    if(t.status==='open'){
     if(t.host!==sender&&roleRank(roleOf(db,phone))<1)return {error:'Only the host or staff can begin the tournament.'};
     return beginTournament(db,group);
    }
    if(t.status==='running'){
     if(t.host!==sender&&roleRank(roleOf(db,phone))<1)return {error:'Only the host or staff can continue the tournament.'};
     return nextTournamentMatch(db,group,t);
    }
    return {error:'This tournament is not open.'};
   });
   if(r.error)return reply('🏆 '+r.error);
   const lines=tournamentUpdateText(r,prefix);
   const mentions=[];
   if(r.match){mentions.push(r.match.a,r.match.b);}
   if(r.champion)mentions.push(r.champion);
   const text=['🏆 *TOURNAMENT STARTED* 🏆','',...lines].join('\n');
   if(sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text,mentions},{quoted:message});
   return reply(text);
  }
  if(action==='cancel'||action==='stop'){
   const r=await updateDatabase(db=>{
    const t=getTournament(db,group);
    if(!t)return {error:'No tournament in this group.'};
    if(t.host!==sender&&roleRank(roleOf(db,phone))<1)return {error:'Only the host or staff can cancel the tournament.'};
    return cancelTournament(db,group)?{ok:true}:{error:'No open tournament to cancel.'};
   });
   return reply(r.error?'🏆 '+r.error:'🏳️ Tournament cancelled.');
  }
  // Status view.
  const db=await readDatabase(),t=getTournament(db,group);
  if(!t||t.status==='expired'||t.status==='cancelled')return reply(guide(prefix));
  if(t.status==='open'){
   const minutes=Math.max(1,Math.ceil((t.expiresAt-Date.now())/60000));
   return reply('🏆 *TOURNAMENT SIGNUP*\n\n👥 Riders ('+t.players.length+'/'+TOURNAMENT_MAX+'):\n'+(t.players.length?t.players.map((id,i)=>(i+1)+'. '+nameOf(db,id)).join('\n'):'_No riders yet._')+'\n\n⏳ Closes in about '+minutes+' minute(s).\n➤ '+prefix+'tournament join\n➤ '+prefix+'tournament begin');
  }
  if(t.status==='running')return reply('🏆 *TOURNAMENT RUNNING*\n\n'+bracketLines(t,db).join('\n')+'\n\n⚔️ Active matches use '+prefix+'battle fight and '+prefix+'battlefight <slot>.\n➤ Resume next match: '+prefix+'tournament next\n🏳️ Cancel: '+prefix+'tournament cancel');
  return reply('🏆 *TOURNAMENT FINISHED*\n\n'+bracketLines(t,db).join('\n')+'\n\n➤ Start again: '+prefix+'tournament start');
 }
};
