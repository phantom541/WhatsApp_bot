import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
export default {name:'tournament-join',aliases:['tournamentjoin'],description:'Register for the current COCO tournament',async execute({sender,reply,phone,prefix}){
 const result=await updateDatabase(db=>{
  const t=db.activeTournament;if(!t||t.status!=='registration')return {error:'No tournament is currently accepting registrations.'};
  if(Date.now()>t.registrationEndsAt)return {error:'Tournament registration has closed.'};
  if(t.disqualified?.includes(sender))return {error:'You are disqualified from this tournament.'};
  if(t.participants.some(p=>p.jid===sender))return {error:'You are already registered.'};
  const p=db.players?.[sender];if(!p)return {error:'Register with COCO first.'};
  if(t.requirements.toLowerCase()!=='none'&&!t.requirements.toLowerCase().includes('registered'))return {error:'Entry requirements need referee review. Contact the tournament organizer to verify eligibility.'};
  const fee=t.fee||0;if((p.coins||0)<fee)return {error:'You need '+fee+' pouch gold to pay the entry fee.'};
  if(t.participants.length>=t.maxParticipants)return {error:'The tournament is full.'};
  p.coins=(p.coins||0)-fee;t.participants.push({jid:sender,name:p.whatsappName||p.username||sender.split('@')[0],joinedAt:Date.now()});
  if(t.participants.length>=t.maxParticipants)t.status='full';
  return {ok:true,name:t.name,count:t.participants.length,max:t.maxParticipants,status:t.status};
 });
 if(result.error)return reply(result.error);
 return reply('✅ Registered for *'+result.name+'*! Participant '+result.count+'/'+result.max+'.'+(result.status==='full'?' Registration is full.':''));
}};