import {readDatabase,updateDatabase} from '../lib/database.js';
import {groupId,world} from '../lib/world-events.js';
import {randomInt} from 'node:crypto';

const clean=s=>String(s||'').replace(/[\\r\\n*_~`]/g,'').slice(0,60);
const tag=(jid,name)=>'@'+clean(name||jid?.split('@')[0]||'player');

export default {name:'tch',description:'Tournament challenge: send, accept, reject or cancel',async execute({sender,reply,args,prefix,message}){
 const group=groupId(message?.key?.remoteJid);
 if(!group)return reply('🏆 Tournament challenges are available in WhatsApp groups.');
 const action=(args[0]||'').toLowerCase();
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 if(action==='--accept'||action==='accept'){
  const result=await updateDatabase(data=>{
   const invite=data.tournamentChallenges?.[group];
   if(!invite||invite.expiresAt<=Date.now()){if(invite)delete data.tournamentChallenges[group];return {error:'No active tournament challenge.'}}
   if(invite.to!==sender)return {error:'Only the challenged player may accept.'};
   if(world(data).battles[group]||world(data).spawns[group])return {error:'This group already has an active battle or spawn.'};
   const first=randomInt(2)===0?invite.from:invite.to;
   const four=randomInt(2)===0?invite.from:invite.to;
   delete data.tournamentChallenges[group];
   data.tournamentDraws||={};
   data.tournamentDraws[group]={challenger:invite.from,challenged:invite.to,firstTurn:first,fourSwitches:four,drawnAt:Date.now()};
   return {ok:true,first,four,from:invite.from,to:invite.to,fromName:invite.fromName,toName:invite.toName};
  });
  if(result.error)return reply(result.error);
  const firstName=result.first===result.from?result.fromName:result.toName;
  const fourName=result.four===result.from?result.fromName:result.toName;
  const three=result.four===result.from?result.to:result.from;
  const threeName=three===result.from?result.fromName:result.toName;
  return reply('🎲 *TOURNAMENT DRAW RESULTS!* 🎲\\n\\n🥇 First turn: '+tag(result.first,firstName)+'\\n🔁 Switch draw: '+tag(result.four,fourName)+' gets 4 switches, '+tag(three,threeName)+' gets 3.\\n\\n⚔️ The match may begin. '+tag(result.first,firstName)+' starts!');
 }
 if(action==='--reject'||action==='reject'){
  const r=await updateDatabase(data=>{const i=data.tournamentChallenges?.[group];if(!i||i.expiresAt<=Date.now()){if(i)delete data.tournamentChallenges[group];return {error:'No active tournament challenge.'}}if(i.to!==sender)return {error:'Only the challenged player may reject.'};delete data.tournamentChallenges[group];return {ok:true,from:i.from,fromName:i.fromName}});
  return reply(r.error||'❌ Tournament challenge rejected by '+tag(sender,p.whatsappName)+'. '+tag(r.from,r.fromName)+' has been notified.');
 }
 if(action==='--cancel'||action==='cancel'){
  const r=await updateDatabase(data=>{const i=data.tournamentChallenges?.[group];if(!i)return {error:'No pending tournament challenge to cancel.'};if(i.from!==sender)return {error:'Only the challenger may cancel.'};delete data.tournamentChallenges[group];return {ok:true,to:i.to,toName:i.toName}});
  return reply(r.error||'🚫 Tournament challenge cancelled by '+tag(sender,p.whatsappName)+'. '+tag(r.to,r.toName)+' has been notified.');
 }
 const ctx=message?.message?.extendedTextMessage?.contextInfo;
 const target=ctx?.mentionedJid?.find(j=>j!==sender)||ctx?.participant;
 if(!target)return reply('Tag or reply to the opponent: '+prefix+'tch @player');
 if(target===sender)return reply('You cannot challenge yourself.');
 const result=await updateDatabase(data=>{
  const a=data.players?.[sender],b=data.players?.[target];
  if(!a||!b)return {error:'Both tournament players must be registered with COCO.'};
  if(world(data).battles[group]||world(data).spawns[group])return {error:'This group already has an active battle or spawn.'};
  data.tournamentChallenges||={};
  const old=data.tournamentChallenges[group];if(old&&old.expiresAt>Date.now())return {error:'A tournament challenge is already pending in this group.'};
  data.tournamentChallenges[group]={from:sender,to:target,fromName:a.whatsappName||a.username||sender.split('@')[0],toName:b.whatsappName||b.username||target.split('@')[0],createdAt:Date.now(),expiresAt:Date.now()+180000};
  return {ok:true,to:target,toName:b.whatsappName||b.username||target.split('@')[0]};
 });
 if(result.error)return reply(result.error);
 const opponent=tag(result.to,result.toName),challenger=tag(sender,p.whatsappName||p.username);
 return reply('🏆 *Tournament Challenge!* 🏆\\n\\n⚔️ '+challenger+' has challenged '+opponent+' to a tournament match!\\n🎲 _Lucky draw will decide turn order & switches (4 vs 3) on accept._\\n\\n👉 '+opponent+' use *'+prefix+'tch --accept* or *'+prefix+'tch --reject*.\\n_[Cancel with '+prefix+'tch --cancel]_');
}};