import {readDatabase,updateDatabase} from '../lib/database.js';
const clean=s=>String(s||'').trim().slice(0,30);
function guildOf(db,id){return db.guilds?.[db.players?.[id]?.guildId]||null}
function role(g,id){return id===g?.leader?'leader':g?.officers?.includes(id)?'officer':g?.members?.includes(id)?'member':null}
function findGuild(db,q){q=String(q||'').toLowerCase();return Object.values(db.guilds||{}).find(g=>g.id.toLowerCase()===q||g.id.slice(0,8).toLowerCase()===q||g.name.toLowerCase()===q)||null}
function activeWar(db,a,b){return Object.values(db.guildWars||{}).find(w=>w.status==='active'&&((w.guildA===a&&w.guildB===b)||(w.guildA===b&&w.guildB===a)))}
export default {name:'guildwar',aliases:['gw'],description:'Challenge rival guilds to a week-long war',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'help').toLowerCase(),tail=args.slice(1);
 if(action==='help')return reply('⚔️ *GUILD WAR PROTOCOL*\n\n'+prefix+'guildwar challenge <guild name/ID>\n'+prefix+'guildwar accept\n'+prefix+'guildwar decline\n'+prefix+'guildwar status\n'+prefix+'guildwar top\n\n🏰 Guild leaders/officers challenge or accept. Guild members earn 1 war point for each PvP victory over a member of the rival guild. Wars last 7 days.');
 if(action==='challenge'){
  const result=await updateDatabase(db=>{db.guilds||={};db.guildWarInvites||={};db.guildWars||={};const g=guildOf(db,sender);if(!g)return {error:'Join or create a guild first.'};if(!['leader','officer'].includes(role(g,sender)))return {error:'Only guild leaders and officers can start a war.'};const target=findGuild(db,tail.join(' '));if(!target)return {error:'Guild not found. Use !guild top or !guild info to find guilds.'};if(target.id===g.id)return {error:'Your guild cannot declare war on itself.'};if(activeWar(db,g.id,target.id))return {error:'These guilds are already at war.'};if(Object.values(db.guildWarInvites).some(i=>i.status==='pending'&&((i.guildA===g.id&&i.guildB===target.id)||(i.guildA===target.id&&i.guildB===g.id))))return {error:'A war invitation between these guilds is already pending.'};const id=randomUUID();db.guildWarInvites[id]={id,guildA:g.id,guildB:target.id,challenger:sender,createdAt:Date.now(),expiresAt:Date.now()+86400000,status:'pending'};return {ok:true,target:target.name,id};});
  return reply(result.error||'⚔️ *GUILD WAR DECLARED*\n🏰 '+result.target+' has received your challenge.\n⏳ The invitation expires in 24 hours.\nThe rival guild leader/officer can use '+prefix+'guildwar accept or '+prefix+'guildwar decline.');
 }
 if(action==='accept'||action==='decline'){
  const result=await updateDatabase(db=>{db.guildWarInvites||={};db.guildWars||={};const g=guildOf(db,sender);if(!g)return {error:'You must belong to a guild.'};if(!['leader','officer'].includes(role(g,sender)))return {error:'Only guild leaders and officers can respond.'};const invite=Object.values(db.guildWarInvites).find(i=>i.status==='pending'&&i.guildB===g.id);if(!invite||invite.expiresAt<=Date.now())return {error:'No valid incoming Guild War invitation.'};if(action==='decline'){invite.status='declined';return {declined:true,other:db.guilds[invite.guildA]?.name||'Rival guild'};}if(activeWar(db,invite.guildA,invite.guildB))return {error:'These guilds already have an active war.'};const war={id:invite.id,guildA:invite.guildA,guildB:invite.guildB,scoreA:0,scoreB:0,status:'active',startedAt:Date.now(),endsAt:Date.now()+7*86400000,scoredBattles:[]};db.guildWars[war.id]=war;invite.status='accepted';return {war,names:[db.guilds[war.guildA]?.name,db.guilds[war.guildB]?.name]};});
  if(result.error)return reply(result.error);if(result.declined)return reply('🛑 Guild War invitation from '+result.other+' declined.');
  return reply('⚔️ *GUILD WAR STARTED*\n🏰 '+result.names[0]+'  VS  '+result.names[1]+'\n\n⏳ Duration: 7 days\n🏆 Points: Guild members gain 1 point when they win a PvP duel against the rival guild.\n📊 Check score: '+prefix+'guildwar status');
 }
 if(action==='status'||action==='top'){
  const db=await readDatabase();db.guildWars||={};const g=guildOf(db,sender);
  const wars=Object.values(db.guildWars).filter(w=>w.status==='active'&&(!g||w.guildA===g.id||w.guildB===g.id)).sort((a,b)=>b.scoreA+b.scoreB-a.scoreA-a.scoreB);
  if(!wars.length)return reply('No active Guild Wars. Start one with '+prefix+'guildwar challenge <guild name>.');
  return reply('⚔️ *GUILD WAR SCOREBOARD*\n\n'+wars.slice(0,10).map(w=>{const a=db.guilds?.[w.guildA],b=db.guilds?.[w.guildB];return '🏰 *'+(a?.name||'Guild')+'*  '+w.scoreA+'\n🆚\n🏰 *'+(b?.name||'Guild')+'*  '+w.scoreB+'\n⏳ Ends: '+new Date(w.endsAt).toISOString().slice(0,10)+'\n'+(w.scoreA>w.scoreB?'🔥 Leading: '+a?.name:w.scoreB>w.scoreA?'🔥 Leading: '+b?.name:'⚖️ Tied');}).join('\n\n'));
 }
 return reply('Unknown action. Use '+prefix+'guildwar help.');
}};