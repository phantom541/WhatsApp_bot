import {updateDatabase,readDatabase} from '../lib/database.js';
import {challenge,accept,decline,cancelPvp,pvpState} from '../lib/pvp.js';
import {groupId,world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {moveSlotLimit} from '../lib/moves.js';
import {card} from '../lib/theme.js';
import {mentionTag} from '../lib/battle-announcement.js';

function contextInfo(message){
 const root=message?.message?.ephemeralMessage?.message||message?.message||{};
 return root.extendedTextMessage?.contextInfo||root.imageMessage?.contextInfo||root.videoMessage?.contextInfo||root.documentMessage?.contextInfo||null;
}

export default {
 name:'pvp',
 aliases:['duel'],
 requiresStarter:true,
 description:'Challenge another rider to a friendly dragon duel',
 async execute({sender,reply,args,prefix,message,sock}){
  const group=groupId(message.key.remoteJid);if(!group)return reply('⚔️ PvP duels are available in WhatsApp groups only.');
  const action=(args[0]||'status').toLowerCase();
  if(action==='challenge'){
   const context=contextInfo(message);
   const target=context?.participant||context?.participantPn;
   if(!target)return reply('⚔️ Reply to a rider with '+prefix+'pvp challenge to invite them.');
   const r=await updateDatabase(db=>challenge(db,group,sender,target));
   return reply(r.error?'⚔️ *PVP*\n'+r.error:card('PVP CHALLENGE',['⚔️ You challenged your rival!','✅ Accept: '+prefix+'pvp accept','❌ Decline: '+prefix+'pvp decline','⏳ Invitation lasts 3 minutes.']));
  }
  if(action==='accept'){
   const r=await updateDatabase(db=>{const result=accept(db,group,sender);if(result.error)return result;const b=db.worldEvents.battles[group],secondId=b.turn===b.player?b.opponent:b.player,first=db.players[b.turn],second=db.players[secondId];return {...result,firstJid:b.turn,secondJid:secondId,firstName:first?.name||first?.username||first?.whatsappName||'Challenger',firstDragon:activeDragon(first)?.species||'Dragon',otherName:second?.name||second?.username||second?.whatsappName||'Rival',otherDragon:activeDragon(second)?.species||'Dragon',firstLimit:moveSlotLimit(activeDragon(first)||{}),otherLimit:moveSlotLimit(activeDragon(second)||{})};});
   if(r.error)return reply('⚔️ *PVP*\n'+r.error);
   const text=[
    '⚔️ *PVP BATTLE STARTED*',
    '',
    mentionTag(r.firstJid)+"'s *"+r.firstDragon+"* vs "+mentionTag(r.secondJid)+"'s *"+r.otherDragon+'*',
    '🥇 *'+mentionTag(r.firstJid)+'* plays first.',
    '',
    'Use '+prefix+'battle fight to see your moves, then '+prefix+'battlefight 1-'+r.firstLimit+' to attack.'
   ].join('\n');
   if(sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text,mentions:[r.firstJid,r.secondJid]},{quoted:message});
   return reply(text);
  }
  if(action==='decline'||action==='refuse'){const r=await updateDatabase(db=>decline(db,group,sender));return reply(r.error?'⚔️ '+r.error:'❌ PvP challenge declined.');}
  if(action==='cancel'||action==='forfeit'){const r=await updateDatabase(db=>cancelPvp(db,group,sender));return reply(r?'⚔️ PvP cancelled.':'No PvP challenge or duel to cancel.');}
  if(action==='status'){
   const db=await readDatabase(),b=world(db).battles[group],invite=pvpState(db)[group];
   if(b?.kind==='pvp')return reply(card('PVP STATUS',['⚔️ A PvP duel is active.','🎯 '+(b.turn===sender?'Your turn! Use '+prefix+'battlefight 1-'+moveSlotLimit(activeDragon(db.players[sender])||{}):'Waiting for the other rider.')]));
   if(invite)return reply('⚔️ Pending PvP invitation. Use '+prefix+'pvp accept or '+prefix+'pvp decline.');
   return reply('⚔️ No active PvP duel. Reply to a rider with '+prefix+'pvp challenge to start one.');
  }
  return reply(card('PVP DUEL',[
   '🆚 Reply to a rider with '+prefix+'pvp challenge',
   '✅ '+prefix+'pvp accept',
   '❌ '+prefix+'pvp decline',
   '🏳️ '+prefix+'pvp cancel',
   '📊 '+prefix+'pvp status'
  ]));
 }
};
