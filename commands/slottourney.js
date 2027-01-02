import {updateDatabase} from '../lib/database.js';
import {creditCurrency} from '../lib/economy.js';
import {roleRank,roleOf} from '../lib/roles.js';
import {groupId} from '../lib/world-events.js';
import {rollGrid,settleSpin} from './slot.js';
import {canPay,recordArcadeWin,SLOT_TOURNEY_LOBBY_MS,SLOT_TOURNEY_MAX_ENTRY,SLOT_TOURNEY_MAX_PLAYERS,SLOT_TOURNEY_MIN_ENTRY,SLOT_TOURNEY_SPINS,slotTourneyScores,slotTourneyWinner} from '../lib/minigames.js';

const nameOf=(db,id)=>{const p=db.players?.[id];return p?.whatsappName||p?.username||String(id||'').split('@')[0];};
const lobbyOpen=(lobby,now)=>lobby&&lobby.status==='open'&&Number(lobby.expiresAt)>now;
const guide=prefix=>[
 '🎰 *SLOT TOURNAMENT*',
 'Five scored spins each. Highest total wins the entry pot.',
 '1️⃣ Host opens a lobby: '+prefix+'slottourney start <entry>',
 '2️⃣ Riders join: '+prefix+'slottourney join',
 '3️⃣ Host begins: '+prefix+'slottourney begin',
 'Entry: '+SLOT_TOURNEY_MIN_ENTRY+'-'+SLOT_TOURNEY_MAX_ENTRY.toLocaleString('en-US')+' Berries. Riders: 2-'+SLOT_TOURNEY_MAX_PLAYERS+'.',
 'Lobby lasts 5 minutes.',
 'Status: '+prefix+'slottourney status • Cancel: '+prefix+'slottourney cancel'
].join('\n');

export default {
 name:'slottourney',
 aliases:['slottournament','spinwar'],
 description:'Group slot tournament: five scored spins each, highest total wins the entry pot',
 async execute({sender,reply,prefix,args,message,phone}){
  const group=groupId(message?.key?.remoteJid);
  if(!group)return reply('🎰 Slot tournaments run in WhatsApp groups only.');
  const action=(args[0]||'status').toLowerCase();
  const result=await updateDatabase(db=>{
   db.minigames||={};
   db.minigames.slotTourney||={};
   const now=Date.now();
   const lobby=db.minigames.slotTourney[group];
   if(action==='start'){
    const entry=Number(args[1]);
    if(!Number.isSafeInteger(entry)||entry<SLOT_TOURNEY_MIN_ENTRY||entry>SLOT_TOURNEY_MAX_ENTRY){
     return {error:'Usage: '+prefix+'slottourney start <entry> ('+SLOT_TOURNEY_MIN_ENTRY+'-'+SLOT_TOURNEY_MAX_ENTRY.toLocaleString('en-US')+' Berries).'};
    }
    if(lobbyOpen(lobby,now))return {error:'A slot tournament lobby is already open in this group.'};
    db.minigames.slotTourney[group]={status:'open',host:sender,entry,players:[sender],expiresAt:now+SLOT_TOURNEY_LOBBY_MS,createdAt:now};
    return {started:true,entry};
   }
   if(action==='join'){
    if(!lobbyOpen(lobby,now))return {error:'No open slot tournament lobby. Start one with '+prefix+'slottourney start <entry>.'};
    if(lobby.players.includes(sender))return {error:'You already joined this lobby.'};
    if(lobby.players.length>=SLOT_TOURNEY_MAX_PLAYERS)return {error:'This lobby is full ('+SLOT_TOURNEY_MAX_PLAYERS+' riders).'};
    lobby.players.push(sender);
    return {joined:true,entry:lobby.entry,count:lobby.players.length,players:lobby.players.map(id=>nameOf(db,id))};
   }
   if(action==='begin'||action==='run'){
    if(!lobbyOpen(lobby,now))return {error:'No open slot tournament lobby to begin.'};
    if(lobby.host!==sender&&roleRank(roleOf(db,phone))<1)return {error:'Only the host or staff can begin the tournament.'};
    const entry=lobby.entry;
    const paid=lobby.players.filter(id=>canPay(db.players?.[id],entry));
    if(paid.length<2)return {error:'At least 2 riders with enough Berries are needed. Entry: '+entry.toLocaleString('en-US')+' Berries.'};
    for(const id of paid)db.players[id].coins=Number(db.players[id].coins)-entry;
    const scores=slotTourneyScores(paid,()=>settleSpin(rollGrid().grid,entry).payout);
    const winner=slotTourneyWinner(scores),pot=entry*paid.length;
    const credited=creditCurrency(db.players[winner.id],pot);
    if(credited.error)return credited;
    recordArcadeWin(db.players[winner.id],'slotTourney',pot);
    const scoreLines=scores
     .sort((a,b)=>b.total-a.total||b.best-a.best)
     .map((score,index)=>(index+1)+'. '+nameOf(db,score.id)+' — '+score.total.toLocaleString('en-US')+' total (best spin '+score.best.toLocaleString('en-US')+')');
    db.minigames.slotTourney[group]={status:'finished',entry,pot,winner:winner.id,players:paid,scores,finishedAt:now};
    return {done:true,entry,pot,winnerName:nameOf(db,winner.id),winnerTotal:winner.total,scoreLines,winnerBalance:db.players[winner.id].coins};
   }
   if(action==='cancel'||action==='stop'){
    if(!lobbyOpen(lobby,now))return {error:'No open slot tournament lobby to cancel.'};
    if(lobby.host!==sender&&roleRank(roleOf(db,phone))<1)return {error:'Only the host or staff can cancel the tournament.'};
    delete db.minigames.slotTourney[group];
    return {cancelled:true};
   }
   if(lobby?.status==='finished'){
    return {finished:true,pot:lobby.pot,winnerName:nameOf(db,lobby.winner),scoreLines:[...lobby.scores].sort((a,b)=>b.total-a.total).map((score,index)=>(index+1)+'. '+nameOf(db,score.id)+' — '+score.total.toLocaleString('en-US')+' total')};
   }
   if(!lobbyOpen(lobby,now))return {guide:true};
   return {open:true,entry:lobby.entry,players:lobby.players.map(id=>nameOf(db,id)),minutes:Math.max(1,Math.ceil((lobby.expiresAt-now)/60000))};
  });
  if(result.error)return reply('🎰 '+result.error);
  if(result.guide)return reply(guide(prefix));
  if(result.cancelled)return reply('🏳️ Slot tournament cancelled.');
  if(result.started){
   return reply('🎰 *SLOT TOURNAMENT OPEN* 🎰\n\nEntry: '+result.entry.toLocaleString('en-US')+' Berries\n🎟️ '+SLOT_TOURNEY_SPINS+' scored spins each. Highest total wins the pot.\n➤ Join: '+prefix+'slottourney join\n➤ Begin: '+prefix+'slottourney begin (host)\n👥 Riders: 2-'+SLOT_TOURNEY_MAX_PLAYERS+' • Lobby lasts 5 minutes.');
  }
  if(result.joined){
   return reply('🎰 *JOINED SLOT TOURNAMENT*\n👥 Riders ('+result.count+'/'+SLOT_TOURNEY_MAX_PLAYERS+'):\n'+result.players.map((name,index)=>(index+1)+'. '+name).join('\n')+'\n\n⏳ Entry: '+result.entry.toLocaleString('en-US')+' Berries. Host begins with '+prefix+'slottourney begin.');
  }
  if(result.done){
   return reply('🎰 *SLOT TOURNAMENT RESULT* 🎰\n\n🎟️ '+SLOT_TOURNEY_SPINS+' spins each • Entry: '+result.entry.toLocaleString('en-US')+' Berries\n'+result.scoreLines.join('\n')+'\n\n🏆 Winner: '+result.winnerName+' ('+result.winnerTotal.toLocaleString('en-US')+' total)\n🍓 Pot: +'+result.pot.toLocaleString('en-US')+' Berries\n👛 Winner pouch: '+result.winnerBalance.toLocaleString('en-US')+' Berries.');
  }
  if(result.open){
   return reply('🎰 *SLOT TOURNAMENT LOBBY*\nEntry: '+result.entry.toLocaleString('en-US')+' Berries • Closes in about '+result.minutes+' minute(s).\n👥 Riders ('+result.players.length+'/'+SLOT_TOURNEY_MAX_PLAYERS+'):\n'+result.players.map((name,index)=>(index+1)+'. '+name).join('\n')+'\n\n➤ Join: '+prefix+'slottourney join\n➤ Begin: '+prefix+'slottourney begin');
  }
  return reply('🎰 *LAST SLOT TOURNAMENT*\n\n🏆 Winner: '+result.winnerName+' • Pot: '+result.pot.toLocaleString('en-US')+' Berries\n'+result.scoreLines.join('\n')+'\n\n➤ New lobby: '+prefix+'slottourney start <entry>');
 }
};
