import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {phoneDigits} from '../lib/identity.js';
export default {name:'tournament',description:'Tournament status, disqualification, cancel and close',async execute({sender,reply,args,phone,prefix,sock}){
 const action=(args[0]||'status').toLowerCase(),db=await readDatabase(),t=db.activeTournament;
 if(action==='status'){
  if(!t)return reply('No tournament is configured.');
  return reply('🏆 *'+t.name+'*\nStatus: '+t.status+'\nParticipants: '+t.participants.length+'/'+t.maxParticipants+'\nPrize: '+t.reward+'\nRules: '+t.rules);
 }
 if(!['creator','owner','officer'].includes(roleOf(db,phone)))return reply('Owner, Officer or Creator access required for tournament administration.');
 if(action==='dq'||action==='disqualify'){
  const target=phoneDigits(args[1]||'');if(target.length<8||target.length>15)return reply('Usage: '+prefix+'tournament dq PLAYER_NUMBER reason');
  const reason=args.slice(2).join(' ').slice(0,300)||'Tournament rule violation';
  const r=await updateDatabase(data=>{const x=data.activeTournament;if(!x)return 'No active tournament.';const participant=x.participants.find(p=>p.jid===target||String(p.jid).split('@')[0]===target||String(p.jid).replace(/\D/g,'')===target);if(!participant)return 'That player is not registered.';if(!x.disqualified.includes(participant.jid))x.disqualified.push(participant.jid);x.participants=x.participants.filter(p=>p.jid!==participant.jid);x.matches.push({type:'disqualification',player:participant.jid,reason,at:Date.now()});return '🚫 '+participant.name+' disqualified. Reason: '+reason});
  return reply(r);
 }
 if(action==='cancel'||action==='close'){
  const r=await updateDatabase(data=>{if(!data.activeTournament)return 'No tournament is active.';data.activeTournament.status=action==='cancel'?'cancelled':'closed';return 'Tournament '+action+'ed.'});
  return reply(r);
 }
 if(action==='start'){
  const r=await updateDatabase(data=>{const x=data.activeTournament;if(!x)return 'No tournament is configured.';if(x.participants.length<2)return 'Need at least 2 registered participants.';x.status='active';x.startedAt=Date.now();return 'Tournament started with '+x.participants.length+' participants. Rules are locked.'});
  return reply(r);
 }
 return reply('🏆 Tournament commands:\n'+prefix+'tournament status\n'+prefix+'tournament start\n'+prefix+'tournament dq NUMBER reason\n'+prefix+'tournament close\n'+prefix+'tournament cancel');
}};