import {randomBytes,randomUUID} from 'node:crypto';
import {transferGuildDragons,releaseGuildDragons} from '../lib/guild-dragons.js';
import {readDatabase,updateDatabase} from '../lib/database.js';
import {riderScore} from '../lib/rider-progression.js';
import {phoneDigits} from '../lib/identity.js';
import {targetFromMessage} from '../lib/admin.js';
import {ensureGuild,guildProgressLines,guildLevel,donateToGuild,fundGuildProject,GUILD_PROJECT_COST,GUILD_MAX_LEVEL,GUILD_WEEKLY_MISSION_REWARD} from '../lib/guild-progression.js';

const INVITE_LIFETIME=24*60*60*1000;
const clean=(value,max=36)=>String(value||'').replace(/[\r\n*_~`]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
const display=player=>clean(player?.whatsappName||player?.username||'Rider')||'Rider';
const points=player=>Math.max(0,Number(riderScore(player))||0);
function ensure(db){db.guilds||={};db.guildInvites||={};for(const guild of Object.values(db.guilds))ensureGuild(guild);}
function findGuild(db,id){const g=Object.values(db.guilds||{}).find(g=>g.id===id);return g?ensureGuild(g):null;}
function memberGuild(db,sender){return findGuild(db,db.players?.[sender]?.guildId);}
function role(guild,sender){return sender===guild.leader?'leader':guild.officers?.includes(sender)?'officer':guild.members?.includes(sender)?'member':null;}
function roster(db,guild){return (guild.members||[]).map(id=>({id,player:db.players?.[id]||{},role:role(guild,id)}));}
const safeAmount=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;};
export function guildAssets(db,guild){
 return (guild.members||[]).reduce((sum,id)=>sum+safeAmount(db.players?.[id]?.coins)+safeAmount(db.players?.[id]?.bank),0);
}
export function guildRows(db){
 ensure(db);
 return Object.values(db.guilds).map(g=>({guild:g,count:(g.members||[]).length,score:(g.members||[]).reduce((n,id)=>n+points(db.players?.[id]||{}),0)})).sort((a,b)=>b.score-a.score||b.count-a.count||a.guild.name.localeCompare(b.guild.name));
}
export function guildCard(db,guild){
 ensureGuild(guild);
 const rank={leader:0,officer:1,member:2};
 const members=roster(db,guild).sort((a,b)=>(rank[a.role]??9)-(rank[b.role]??9)||display(a.player).localeCompare(display(b.player)));
 const total=members.reduce((sum,m)=>sum+points(m.player),0);
 const dragonCount=members.reduce((sum,m)=>sum+(Array.isArray(m.player?.dragons)?m.player.dragons.length:0),0);
 const rosterLines=members.map((m,i)=>{
  const icon={leader:'👑',officer:'🛡️',member:'🐉'}[m.role]||'🐉';
  const suffix=m.role==='leader'?' · Leader':m.role==='officer'?' · Officer':'';
  return icon+' '+String(i+1).padStart(2,'0')+'. '+display(m.player)+suffix;
 });
 return [
  '🏰 *'+guild.name+'*',
  '👑 Leader: '+display(db.players?.[guild.leader]),
  '👥 Members: '+members.length+' / Unlimited',
  '💰 Assets: '+guildAssets(db,guild).toLocaleString('en-US')+' Berries',
  '🐉 Guild dragons: '+dragonCount.toLocaleString('en-US'),
  '💠 Combined rider score: '+total.toLocaleString('en-US'),
  ...guildProgressLines(guild),
  '',
  '*Guild members*',
  ...rosterLines,
  '',
  '📅 Founded: '+new Date(guild.createdAt||Date.now()).toISOString().slice(0,10)
 ].join('\n');
}
export function guildPositionMarker(position){
 const markers={1:'🥇',2:'🥈',3:'🥉',4:'4️⃣',5:'5️⃣',6:'6️⃣',7:'7️⃣',8:'8️⃣',9:'9️⃣',10:'🔟'};
 return markers[position]||String(position)+'.';
}
export function formatGuildList(db,rows,prefix='!'){
 const body=rows.length?rows.map((r,i)=>{
  const medal=guildPositionMarker(i+1);
  const leader=display(db.players?.[r.guild.leader]);
  const level=guildLevel(r.guild.xp||0);
  return medal+' *'+r.guild.name+'*\n👑 Leader: '+leader+'\n🏅 Level '+level+'  •  👥 '+r.count+' members  •  💠 '+r.score.toLocaleString('en-US')+' points';
 }).join('\n\n'):'No guilds have been founded yet.';
 return '✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐂𝐎𝐃𝐄𝐗 ◈ ═══ ✧\n\n'+body+'\n\n⌬ '+prefix+'guild info <number|name>';
}
export function formatGuildDirectory(db,rows,prefix='!'){
 const body=rows.length?rows.map((r,i)=>String(i+1).padStart(2,'0')+'. '+r.guild.name).join('\n'):'No guilds have been founded yet.';
 return '🏰 *GUILD DIRECTORY*\n\n'+body+(rows.length?'\n\nUse '+prefix+'guild info <number|name> for guild details.':'');
}
export default {name:'guild',aliases:['g'],description:'Create and manage rider guilds',async execute({sender,reply,args,prefix,message}){
 const action=String(args[0]||'help').toLowerCase(),tail=args.slice(1);
 if(action==='help')return reply([
  '🏰 *GUILD SYSTEM*',
  '',
  '*Commands*',
  '• '+prefix+'guild create <name>  · Create a guild',
  '• '+prefix+'guild invite  · Generate an invite',
  '• '+prefix+'guild join <code>  · Join a guild',
  '• '+prefix+'guilds  · List all guild names',
  '• '+prefix+'guild info [number|name]  · View assets, member count and full roster',
  '• '+prefix+'guild members [number|name]  · View a guild roster',
  '• '+prefix+'guild list  · View guild rankings (leader shown)',
  '• '+prefix+'guild top  · View top guilds (leader shown)',
  '• '+prefix+'guild promote @member  · Promote a member (or reply)',
  '• '+prefix+'guild demote @member  · Demote an officer (or reply)',
  '• '+prefix+'guild kick @member  · Remove a member (or reply)',
  '• '+prefix+'guild leader @member  · Transfer leadership (or reply)',
  '• '+prefix+'guild donate <amount>  · Move Berries into the guild treasury',
  '• '+prefix+'guild upgrade  · Leader spends '+GUILD_PROJECT_COST+' treasury Berries for +100 Guild XP',
  '• '+prefix+'guild mission  · View the weekly guild mission',
  '• '+prefix+'guild leave  · Leave your guild',
  '• '+prefix+'guild disband  · Disband your guild',
  '',
  '*Guild rules*',
  '• One guild per rider',
  '• Unlimited guild members',
  '• Invites expire after 24 hours',
  '• Guild creation is free',
  '• Guild XP grows from members\' wild wins, captures, dungeon floors, bosses, PvP, raids and tournaments',
  '• Guild levels unlock perks such as +3% Berries from wild and PvP wins per level above 1',
  '• Each week the guild gets one shared mission. Completing it adds '+GUILD_WEEKLY_MISSION_REWARD+' Berries to the treasury',
  '• Max guild level: '+GUILD_MAX_LEVEL
 ].join('\n'));
 if(action==='create'){
  const name=clean(tail.join(' '));
  if(name.length<3)return reply('Give your guild a name of at least 3 characters. Usage: '+prefix+'guild create <name>');
  const result=await updateDatabase(db=>{
   ensure(db);const p=db.players?.[sender];if(!p)return {error:'Register as a rider first.'};
   if(memberGuild(db,sender))return {error:'You already belong to a guild. Leave it before creating another.'};
   if(Object.values(db.guilds).some(g=>g.name.toLowerCase()===name.toLowerCase()))return {error:'That guild name is already taken.'};
   const id=randomUUID(),guild={id,name,leader:sender,officers:[],members:[sender],createdAt:Date.now(),xp:0,treasury:0,level:1};
   db.guilds[id]=guild;p.guildId=id;return {guild};
  });
  return reply(result.error||'✧ ═══ ◈ 𝐆𝐔𝐈𝐋𝐃 𝐅𝐎𝐔𝐍𝐃𝐄𝐃 ◈ ═══ ✧\n\n🏰 *'+result.guild.name+'*\n👑 Founder  /  '+display((await readDatabase()).players?.[sender])+'\n👥 Member capacity  /  Unlimited\n\n📨 Create an invite: '+prefix+'guild invite\n⌬ Manage your guild: '+prefix+'guild help');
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
  const db=await readDatabase();
  return reply(formatGuildList(db,guildRows(db).slice(0,10),prefix));
 }
 if(action==='info'||action==='members'){
  const db=await readDatabase(),rows=guildRows(db),query=tail.join(' ').trim().toLowerCase();
  let guild=null;
  if(query){
   if(/^\d+$/.test(query))guild=rows[Number(query)-1]?.guild||null;
   if(!guild)guild=rows.find(r=>r.guild.name.toLowerCase()===query)?.guild||rows.find(r=>r.guild.name.toLowerCase().includes(query))?.guild||null;
   if(!guild)return reply('Guild not found. Use '+prefix+'guilds to see guild names and numbers.');
  }else guild=memberGuild(db,sender);
  if(!guild)return reply('You are not in a guild. Use '+prefix+'guilds to browse names, then '+prefix+'guild info <number|name>.');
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
   if(guild.leader===sender)return {error:'The guild leader cannot leave. Transfer leadership with '+prefix+'guild leader @member (or reply) or disband the guild.'};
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
   releaseGuildDragons(db,guild,sender);for(const id of guild.members||[])if(db.players?.[id])delete db.players[id].guildId;
   delete db.guilds[guild.id];for(const [code,invite] of Object.entries(db.guildInvites))if(invite.guildId===guild.id)delete db.guildInvites[code];
   return {name:guild.name};
  });
  return reply(result.error||'💥 Guild *'+result.name+'* has been disbanded. All memberships and invitations were cleared.');
 }
 if(['promote','demote','kick','leader'].includes(action)){
  const resolved=targetFromMessage(message,tail),targetQuery=resolved.target;
  if(!targetQuery)return reply('Usage: '+prefix+'guild '+action+' @member, or reply to their message.');
  const result=await updateDatabase(db=>{
   ensure(db);const guild=memberGuild(db,sender);if(!guild)return {error:'You are not in a guild.'};
   const actorRole=role(guild,sender);if(!['leader','officer'].includes(actorRole))return {error:'Only the guild leader and officers can manage members.'};
   const target=guild.members.find(id=>id===targetQuery||phoneDigits(id)===phoneDigits(targetQuery)||phoneDigits(db.players?.[id]?.phoneNumber)===phoneDigits(targetQuery));
   if(!target)return {error:'That rider is not in your guild.'};
   const targetRole=role(guild,target);
   if(action==='leader'){
    if(actorRole!=='leader')return {error:'Only the current leader can transfer leadership.'};
    if(target===sender)return {error:'You are already the leader.'};
    const oldLeader=guild.leader;const movedGuildDragons=transferGuildDragons(db,guild,oldLeader,target);
    guild.leader=target;guild.officers=(guild.officers||[]).filter(id=>id!==target);return {message:'👑 Leadership transferred to '+display(db.players?.[target])+'.'+(movedGuildDragons?' '+movedGuildDragons+' Guild Dragon(s) moved with guild ownership.':'')};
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
 if(action==='donate'){
  const result=await updateDatabase(db=>{ensure(db);return donateToGuild(db,sender,args[1]);});
  return reply(result.error||'🏦 You donated '+result.donated.toLocaleString('en-US')+' Berries to *'+result.guildName+'*.\n💰 Guild treasury: '+result.treasury.toLocaleString('en-US')+' Berries\n👛 Your pouch: '+result.pouch.toLocaleString('en-US')+' Berries');
 }
 if(action==='upgrade'||action==='project'){
  const result=await updateDatabase(db=>{ensure(db);return fundGuildProject(db,sender);});
  if(result.error)return reply(result.error);
  return reply('🏗️ *GUILD PROJECT COMPLETE*\n\n🏰 '+result.guildName+' gained +'+result.xpGain+' Guild XP.\n🏅 Guild level: '+result.fromLevel+' → '+result.level+(result.leveledUp?'  •  New level!':'')+'\n🏦 Treasury: '+result.treasury.toLocaleString('en-US')+' Berries');
 }
 if(action==='mission'||action==='missions'){
  const db=await readDatabase(),guild=memberGuild(db,sender);
  if(!guild)return reply('You are not in a guild. Use '+prefix+'guilds to browse guilds.');
  return reply(['🎯 *GUILD MISSION*','','🏰 '+guild.name,...guildProgressLines(guild)].join('\n'));
 }
 return reply('Unknown guild action. Use '+prefix+'guild help.');
}};
