import {randomBytes,randomUUID} from 'node:crypto';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {riderScore} from '../lib/rider-progression.js';
import {phoneDigits} from '../lib/identity.js';

const INVITE_LIFETIME=24*60*60*1000;
const clean=(value,max=36)=>String(value||'').replace(/[\r\n*_~`]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const display=player=>clean(player?.whatsappName||player?.username||'Rider')||'Rider';
const points=player=>Math.max(0,Number(riderScore(player))||0);
function ensure(db){db.guilds||={};db.guildInvites||={};}
function findGuild(db,id){return Object.values(db.guilds||{}).find(g=>g.id===id)||null;}
function memberGuild(db,sender){return findGuild(db,db.players?.[sender]?.guildId);}
function role(guild,sender){return sender===guild.leader?'leader':guild.officers?.includes(sender)?'officer':guild.members?.includes(sender)?'member':null;}
function roster(db,guild){return (guild.members||[]).map(id=>({id,player:db.players?.[id]||{},role:role(guild,id)}));}
function guildCard(db,guild){
 const rank={leader:0,officer:1,member:2};
 const members=roster(db,guild).sort((a,b)=>(rank[a.role]??9)-(rank[b.role]??9)||display(a.player).localeCompare(display(b.player)));
 const total=members.reduce((sum,m)=>sum+points(m.player),0);
 const rosterLines=members.map((m,i)=>{
  const icon={leader:'👑',officer:'🛡️',member:'🐉'}[m.role]||'🐉';
  const suffix=m.role==='leader'?' · Leader':m.role==='officer'?' · Officer':'';
  return icon+' '+String(i+1).padStart(2,'0')+'. '+display(m.player)+suffix;
 });
 return [
  '🏰 *'+guild.name+'*',
  '👥 Members: '+members.length+' / Unlimited',
  '💠 Combined rider score: '+total.toLocaleString('en-US'),
  '',
  '*Guild members*',
  ...rosterLines,
  '',
  '📅 Founded: '+new Date(guild.createdAt||Date.now()).toISOString().slice(0,10)
 ].join('\n');
}
export function formatGuildList(db,rows,prefix='!'){
 const body=rows.length?rows.map((r,i)=>{
  const medal=['🥇','🥈','🥉'][i]||'〔'+String(i+1).padStart(2,'0')+'〕';
  const members=(r.guild.members||[]).map(id=>display(db.players?.[id])).filter(Boolean);
  const preview=members.length?members.slice(0,5).join(', ')+(members.length>5?' and '+(members.length-5)+' more':''):'No members registered';
  return medal+' *'+r.guild.name+'*\n👥 '+r.count+' members  •  💠 '+r.score.toLocaleString('en-US')+' points\n👤 '+preview;
 }).join('\n\n'):'No guilds have been founded yet.';
 return '✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐂𝐎𝐃𝐄𝐗 ◈ ═══ ✧\n\n'+body+'\n\n⌬ '+prefix+'guild info';
}
export default {name:'guild',aliases:['g'],description:'Create and manage rider guilds',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'help').toLowerCase(),tail=args.slice(1);
 if(action==='help')return reply([
  '🏰 *GUILD SYSTEM*',
  '',
  '*Commands*',
  '• '+prefix+'guild create <name>  · Create a guild',
  '• '+prefix+'guild invite  · Generate an invite',
  '• '+prefix+'guild join <code>  · Join a guild',
  '• '+prefix+'guild info  · View your guild',
  '• '+prefix+'guild members  · View the roster',
  '• '+prefix+'guild list  · View guild rankings',
  '• '+prefix+'guild top  · View top guilds',
  '• '+prefix+'guild promote <number>  · Promote a member',
  '• '+prefix+'guild demote <number>  · Demote an officer',
  '• '+prefix+'guild kick <number>  · Remove a member',
  '• '+prefix+'guild leader <number>  · Transfer leadership',
  '• '+prefix+'guild leave  · Leave your guild',
  '• '+prefix+'guild disband  · Disband your guild',
  '',
  '*Guild rules*',
  '• One guild per rider',
  '• Unlimited guild members',
  '• Invites expire after 24 hours',
  '• Guild creation is free'
 ].join('\n'));
 if(action==='create'){
  const name=clean(tail.join(' '));
  if(name.length<3)return reply('Give your guild a name of at least 3 characters. Usage: '+prefix+'guild create <name>');
  const result=await updateDatabase(db=>{
   ensure(db);const p=db.players?.[sender];if(!p)return {error:'Register as a rider first.'};
   if(memberGuild(db,sender))return {error:'You already belong to a guild. Leave it before creating another.'};
   if(Object.values(db.guilds).some(g=>g.name.toLowerCase()===name.toLowerCase()))return {error:'That guild name is already taken.'};
   const id=randomUUID(),guild={id,name,leader:sender,officers:[],members:[sender],createdAt:Date.now()};
   db.guilds[id]=guild;p.guildId=id;return {guild};
  });
  return reply(result.error||'✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐅𝐎𝐔𝐍𝐃𝐄𝐃 ◈ ═══ ✧\n\n🏰 *'+result.guild.name+'*\n👑 Founder  /  '+display((await readDatabase()).players?.[sender])+'\n👥 Member capacity  /  Unlimited'\n\n📨 Create an invite: '+prefix+'guild invite\n⌬ Manage your guild: '+prefix+'guild help');
 }
 if(action==='join'){
  const code=String(tail[0]||'').toUpperCase().replace(/[^A-F0-9]/g,'');
  if(!code)return reply('Usage: '+prefix+'guild join <invite code>');
  const result=await updateDatabase(db=>{
   ensure(db);const p=db.players?.[sender];if(!p)return {error:'Register as a rider first.'};
   if(memberGuild(db,sender))return {error:'You already belong to a guild. Leave it first.'};
   const invite=db.guildInvites[code];if(!invite||invite.expiresAt<=Date.now()){delete db.guildInvites[code];return {error:'That invite is invalid or expired.'};}
   const guild=findGuild(db,invite.guildId);if(!guild){delete db.guildInvites[code];return {error:'That guild no longer exists.'};}
   guild.members||=[];
   if(!guild.members.includes(sender))guild.members.push(sender);p.guildId=guild.id;return {name:guild.name};
  });
  return reply(result.error||'🌌 You joined *'+result.name+'*. Use '+prefix+'guild info to inspect your new guild.');
 }
 if(action==='list'||action==='top'){
  const db=await readDatabase();ensure(db);
  const rows=Object.values(db.guilds).map(g=>({guild:g,count:(g.members||[]).length,score:(g.members||[]).reduce((n,id)=>n+points(db.players?.[id]||{}),0)})).sort((a,b)=>b.score-a.score||b.count-a.count||a.guild.name.localeCompare(b.guild.name)).slice(0,10);
  return reply(formatGuildList(db,rows,prefix));
 }
 if(action==='info'||action==='members'){
  const db=await readDatabase(),guild=memberGuild(db,sender);
  if(!guild)return reply('You are not in a guild. Create one or join with an invite code.');
  return reply(guildCard(db,guild));
 }
 if(action==='invite'){
  const result=await updateDatabase(db=>{
   ensure(db);const guild=memberGuild(db,sender);if(!guild)return {error:'You are not in a guild.'};
   if(!['leader','officer'].includes(role(guild,sender)))return {error:'Only the guild leader and officers can create invites.'};
   const code=randomBytes(4).toString('hex').toUpperCase();db.guildInvites[code]={guildId:guild.id,createdBy:sender,expiresAt:Date.now()+INVITE_LIFETIME};return {code,name:guild.name};
  });
  return reply(result.error||'📨 *GUILD INVITATION*\n\n🏰 '+result.name+'\n🔑 CODE  /  *'+result.code+'*\n⌛ Expires in 24 hours\n\nShare this command with a registered rider:\n'+prefix+'guild join '+result.code);
 }
 if(action==='leave'){
  const result=await updateDatabase(db=>{
   ensure(db);const guild=memberGuild(db,sender);if(!guild)return {error:'You are not in a guild.'};
   if(guild.leader===sender)return {error:'The guild leader cannot leave. Transfer leadership with '+prefix+'guild leader <number> or disband the guild.'};
   guild.members=guild.members.filter(id=>id!==sender);guild.officers=(guild.officers||[]).filter(id=>id!==sender);delete db.players[sender].guildId;
   for(const [code,invite] of Object.entries(db.guildInvites))if(invite.guildId===guild.id&&guild.members.length===0)delete db.guildInvites[code];
   return {name:guild.name};
  });
  return reply(result.error||'🚪 You left *'+result.name+'*.');
 }
 if(action==='disband'){
  const result=await updateDatabase(db=>{
   ensure(db);const guild=memberGuild(db,sender);if(!guild)return {error:'You are not in a guild.'};
   if(guild.leader!==sender)return {error:'Only the guild leader can disband this guild.'};
   for(const id of guild.members||[])if(db.players?.[id])delete db.players[id].guildId;
   delete db.guilds[guild.id];for(const [code,invite] of Object.entries(db.guildInvites))if(invite.guildId===guild.id)delete db.guildInvites[code];
   return {name:guild.name};
  });
  return reply(result.error||'💥 Guild *'+result.name+'* has been disbanded. All memberships and invitations were cleared.');
 }
 if(['promote','demote','kick','leader'].includes(action)){
  const targetQuery=phoneDigits(tail.join(' '));
  if(targetQuery.length<6)return reply('Usage: '+prefix+'guild '+action+' <player phone number>');
  const result=await updateDatabase(db=>{
   ensure(db);const guild=memberGuild(db,sender);if(!guild)return {error:'You are not in a guild.'};
   const actorRole=role(guild,sender);if(!['leader','officer'].includes(actorRole))return {error:'Only the guild leader and officers can manage members.'};
   const target=guild.members.find(id=>id===tail.join(' ')||phoneDigits(id)===targetQuery||phoneDigits(db.players?.[id]?.phoneNumber)===targetQuery);
   if(!target)return {error:'That rider is not in your guild.'};
   const targetRole=role(guild,target);
   if(action==='leader'){
    if(actorRole!=='leader')return {error:'Only the current leader can transfer leadership.'};
    if(target===sender)return {error:'You are already the leader.'};
    guild.leader=target;guild.officers=(guild.officers||[]).filter(id=>id!==target);return {message:'👑 Leadership transferred to '+display(db.players?.[target])+'.'};
   }
   if(target===guild.leader||target===sender&&action==='kick')return {error:'That action cannot target the guild leader or yourself.'};
   if(action==='kick'){
    if(actorRole!=='leader'&&targetRole!=='member')return {error:'Officers cannot remove other officers.'};
    guild.members=guild.members.filter(id=>id!==target);guild.officers=(guild.officers||[]).filter(id=>id!==target);delete db.players[target].guildId;return {message:'⚔️ '+display(db.players?.[target])+' was removed from the guild.'};
   }
   if(actorRole!=='leader')return {error:'Only the guild leader can change officer ranks.'};
   guild.officers||=[];
   if(action==='promote'){if(targetRole==='officer')return {error:'That rider is already an officer.'};guild.officers.push(target);return {message:'🛡️ '+display(db.players?.[target])+' is now a guild officer.'};}
   if(targetRole!=='officer')return {error:'That rider is not an officer.'};
   guild.officers=guild.officers.filter(id=>id!==target);return {message:'⬇️ '+display(db.players?.[target])+' is now a regular member.'};
  });
  return reply(result.error||result.message);
 }
 return reply('Unknown guild action. Use '+prefix+'guild help.');
}};
