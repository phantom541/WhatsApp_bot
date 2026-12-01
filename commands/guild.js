import {readDatabase, updateDatabase} from '../lib/database.js';
import {roleOf, roleRank} from '../lib/roles.js';

const clean = value => String(value ?? '').replace(/[\r\n*_~`]/g, '').trim().slice(0, 32);
const guildsOf = db => db.guilds ||= {};
const playerGuild = (db, player) => player?.guildId ? guildsOf(db)[player.guildId] : null;
const role = (guild, jid) => guild?.leader === jid ? 'Leader' : guild?.officers?.includes(jid) ? 'Co-Leader' : 'Member';
const canManage = (guild, jid) => guild && (guild.leader === jid || guild.officers?.includes(jid));
const memberName = (db, jid) => clean(db.players?.[jid]?.whatsappName || 'Rider');
const nameKey = value => clean(value).toLowerCase().replace(/\s+/g, ' ');
const guildByName = (db, value) => Object.values(guildsOf(db)).find(g => nameKey(g.name) === nameKey(value));
const memberCap = level => Math.min(50, 10 + Math.max(0, level - 1) * 5);
const upgradeCost = level => 1000 * level;

function rosterText(db, guild) {
  const members = guild.members || [];
  return members.map((jid, i) => (i + 1) + '. ' + memberName(db, jid) + ' • ' + role(guild, jid)).join('\n') || 'No members.';
}

function combinedMemberWealth(db, guild) {
  return (guild.members || []).reduce((total, jid) => {
    const player = db.players?.[jid];
    if (!player) return total;
    return total + Math.max(0, Number(player.coins) || 0) + Math.max(0, Number(player.bank) || 0);
  }, 0);
}

function infoText(db, guild) {
  return [
    '🏰 *' + clean(guild.name) + '*',
    '━━━━━━━━━━━━━━━━',
    '*Level:* ' + (guild.level || 1) + ' | *Guild XP:* ' + (guild.xp || 0),
    '*Leader:* ' + memberName(db, guild.leader),
    '*Members:* ' + (guild.members?.length || 0) + '/' + memberCap(guild.level || 1),
    '*Guild Bank:* ' + (guild.bank || 0).toLocaleString('en-US') + ' coins',\n    '*Combined Member Wealth:* ' + combinedMemberWealth(db, guild).toLocaleString('en-US') + ' coins',
    '*Guild Power:* ' + (guild.warWins || 0) + ' war wins',
    '━━━━━━━━━━━━━━━━',
    '*Members*',
    rosterText(db, guild)
  ].join('\n');
}

export default {
  name: 'guild',
  description: 'Create and manage global guilds',
  async execute({sender, phone, reply, args = [], prefix, message}) {
    const action = String(args[0] || 'info').toLowerCase();
    const rest = args.slice(1).join(' ').trim();
    const mentioned = message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const replied = message?.message?.extendedTextMessage?.contextInfo?.participant;
    const target = mentioned[0] || replied;

    if (action === 'create') {
      const name = clean(rest);
      if (roleRank(roleOf(await readDatabase(), phone)) < roleRank('mod')) return reply('Only Mods, Owners and the Creator can create guilds.');
      if (name.length < 3) return reply('Usage: ' + prefix + 'guild create <name> (3-32 characters).');
      const result = await updateDatabase(db => {
        if (roleRank(roleOf(db, phone)) < roleRank('mod')) return {error: 'Only Mods, Owners and the Creator can create guilds.'};
        const p = db.players?.[sender];
        if (!p) return {error: 'Register first with ' + prefix + 'register.'};
        if (playerGuild(db, p)) return {error: 'You already belong to a guild. Leave it before creating another.'};
        if (guildByName(db, name)) return {error: 'That guild name is already taken.'};
        const id = 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
        guildsOf(db)[id] = {id, name, leader: sender, officers: [], members: [sender], bank: 0, level: 1, xp: 0, warWins: 0, createdAt: new Date().toISOString(), invites: [], contributions: {}};
        p.guildId = id;
        return {ok: true};
      });
      return reply(result.error || '🏰 Guild *' + name + '* created. You are its Leader. Use ' + prefix + 'guild invite by replying to a player.');
    }

    if (action === 'list') {
      const db = await readDatabase();
      const rows = Object.values(guildsOf(db)).sort((a,b) => (b.level||1)-(a.level||1) || (b.members?.length||0)-(a.members?.length||0)).slice(0, 15);
      return reply('🏰 *COCO GUILDS*\n━━━━━━━━━━━━━━━━\n' + (rows.map((g,i) => (i+1)+'. *'+clean(g.name)+'* • Lv.'+(g.level||1)+' • '+(g.members?.length||0)+'/'+memberCap(g.level||1)+' members').join('\n') || 'No guilds have been founded yet.') + '\n\nUse ' + prefix + 'guild info <name>.');
    }

    if (action === 'leaderboard') {
      const db = await readDatabase();
      const rows = Object.values(guildsOf(db)).sort((a,b) => (b.warWins||0)-(a.warWins||0) || (b.xp||0)-(a.xp||0)).slice(0,10);
      return reply('🏆 *GUILD LEADERBOARD*\n━━━━━━━━━━━━━━━━\n' + (rows.map((g,i)=>(i+1)+'. *'+clean(g.name)+'* • '+(g.warWins||0)+' war wins • Lv.'+(g.level||1)).join('\n') || 'No guild rankings yet.'));
    }

    if (action === 'info') {
      const db = await readDatabase();
      const guild = rest ? guildByName(db, rest) : playerGuild(db, db.players?.[sender]);
      return reply(guild ? infoText(db, guild) : 'You are not in a guild. Use ' + prefix + 'guild list or ' + prefix + 'guild create <name>.');
    }

    if (action === 'join') {
      const name = rest;
      if (!name) return reply('Usage: ' + prefix + 'guild join <name>.');
      const result = await updateDatabase(db => {
        const p = db.players?.[sender], g = guildByName(db, name);
        if (!p) return {error: 'Register first with ' + prefix + 'register.'};
        if (playerGuild(db, p)) return {error: 'You already belong to a guild.'};
        if (!g) return {error: 'Guild not found.'};
        if (!(g.openJoin === true || g.invites?.includes(sender))) return {error: 'This guild is invite-only. Ask its leader or a Co-Leader for an invitation.'};
        if (g.members.length >= memberCap(g.level||1)) return {error: 'That guild is full.'};
        g.members.push(sender); g.invites = (g.invites||[]).filter(x=>x!==sender); p.guildId=g.id;
        return {ok:true,name:g.name};
      });
      return reply(result.error || '🐉 You joined *'+result.name+'*. Use '+prefix+'guild info to view your guild.');
    }

    if (action === 'open' || action === 'private') {
      const result = await updateDatabase(db => {
        const g = playerGuild(db, db.players?.[sender]);
        if (!g || g.leader !== sender) return {error:'Only the Guild Leader can change recruitment settings.'};
        g.openJoin = action === 'open'; return {ok:true};
      });
      return reply(result.error || (action === 'open' ? 'Guild recruitment is now open.' : 'Guild recruitment is now invite-only.'));
    }

    if (action === 'invite') {
      if (!target) return reply('Reply to a registered player or mention them, then use '+prefix+'guild invite.');
      const result = await updateDatabase(db => {
        const g=playerGuild(db,db.players?.[sender]), p=db.players?.[target];
        if (!g || !canManage(g,sender)) return {error:'Only the Leader or Co-Leaders can invite players.'};
        if (!p) return {error:'That player must register first.'};
        if (p.guildId) return {error:'That player already belongs to a guild.'};
        if (g.members.length>=memberCap(g.level||1)) return {error:'Your guild is full.'};
        g.invites ||= []; if(!g.invites.includes(target))g.invites.push(target);
        return {ok:true,name:g.name};
      });
      return reply(result.error || '✉️ Invitation sent. The player can use '+prefix+'guild join '+result.name+'.');
    }

    if (action === 'leave') {
      const result = await updateDatabase(db => {
        const p=db.players?.[sender],g=playerGuild(db,p);
        if(!g)return {error:'You are not in a guild.'};
        if(g.leader===sender && g.members.length>1)return {error:'As Leader, transfer leadership with '+prefix+'guild transfer @player before leaving.'};
        g.members=g.members.filter(x=>x!==sender);g.officers=(g.officers||[]).filter(x=>x!==sender);g.invites=(g.invites||[]).filter(x=>x!==sender);delete p.guildId;
        if(g.leader===sender)delete guildsOf(db)[g.id];
        return {ok:true};
      });
      return reply(result.error || 'You have left your guild.');
    }

    if (action === 'transfer') {
      if (!target) return reply('Reply to or mention the player who should become Leader.');
      const result=await updateDatabase(db=>{
        const g=playerGuild(db,db.players?.[sender]);
        if(!g||g.leader!==sender)return {error:'Only the current Leader can transfer leadership.'};
        if(!g.members.includes(target)||target===sender)return {error:'That player is not an eligible guild member.'};
        g.leader=target;g.officers=(g.officers||[]).filter(x=>x!==target);return {ok:true};
      });
      return reply(result.error || '👑 Guild leadership transferred.');
    }

    if (action === 'promote' || action === 'demote' || action === 'kick') {
      if (!target) return reply('Reply to or mention a guild member.');
      const result=await updateDatabase(db=>{
        const g=playerGuild(db,db.players?.[sender]);
        if(!g||!canManage(g,sender))return {error:'Guild management permission required.'};
        if(!g.members.includes(target)||target===g.leader)return {error:'That player is not an eligible member.'};
        g.officers ||= [];
        if(action==='promote'){
          if(sender!==g.leader)return {error:'Only the Leader can appoint Co-Leaders.'};
          if(g.officers.includes(target))return {error:'That member is already a Co-Leader.'};
          g.officers.push(target);
        }else if(action==='demote'){
          if(sender!==g.leader)return {error:'Only the Leader can remove Co-Leader rank.'};
          if(!g.officers.includes(target))return {error:'That member is not a Co-Leader.'};
          g.officers=g.officers.filter(x=>x!==target);
        }else{
          if(g.leader===target)return {error:'The Leader cannot be kicked.'};
          if(g.officers.includes(target)&&sender!==g.leader)return {error:'Only the Leader can kick a Co-Leader.'};
          g.members=g.members.filter(x=>x!==target);g.officers=g.officers.filter(x=>x!==target);delete db.players[target].guildId;
        }
        return {ok:true};
      });
      return reply(result.error || (action==='kick'?'Member removed from the guild.':'Guild rank updated.'));
    }

    if (action === 'deposit' || action === 'withdraw') {
      const amount=Number(args[1]);
      if(!Number.isSafeInteger(amount)||amount<1)return reply('Usage: '+prefix+'guild '+action+' <amount>.');
      const result=await updateDatabase(db=>{
        const p=db.players?.[sender],g=playerGuild(db,p);
        if(!g)return {error:'You are not in a guild.'};
        if(action==='deposit'){
          if((p.coins||0)<amount)return {error:'Not enough coins in your pouch.'};
          p.coins-=amount;g.bank=(g.bank||0)+amount;
        }else{
          if(!canManage(g,sender))return {error:'Only the Leader or Co-Leaders can withdraw guild funds.'};
          if((g.bank||0)<amount)return {error:'The guild bank does not have enough coins.'};
          g.bank-=amount;p.coins=(p.coins||0)+amount;
        }
        return {ok:true,bank:g.bank,pouch:p.coins||0};
      });
      return reply(result.error || (action==='deposit'?'🏦 Deposited ':'🏦 Withdrew ')+amount.toLocaleString('en-US')+' coins. Guild bank: '+result.bank.toLocaleString('en-US')+'. Your pouch: '+result.pouch.toLocaleString('en-US')+'.');
    }

    if (action === 'upgrade') {
      const result=await updateDatabase(db=>{
        const g=playerGuild(db,db.players?.[sender]);
        if(!g||!canManage(g,sender))return {error:'Only the Leader or Co-Leaders can upgrade the guild.'};
        const level=g.level||1,cost=upgradeCost(level);
        if(level>=10)return {error:'Your guild has reached the maximum level.'};
        if((g.bank||0)<cost)return {error:'Guild upgrade requires '+cost.toLocaleString('en-US')+' coins in the guild bank.'};
        g.bank-=cost;g.level=level+1;return {ok:true,level:g.level,cost};
      });
      return reply(result.error || '⬆️ Guild upgraded to level '+result.level+'! Member capacity is now '+memberCap(result.level)+'.');
    }

    if (action === 'claim') {
      const result=await updateDatabase(db=>{
        const g=playerGuild(db,db.players?.[sender]);
        if(!g)return {error:'You are not in a guild.'};
        const date=new Date().toISOString().slice(0,10);
        if(!g.missions||g.missions.date!==date)return {error:'No guild mission progress today.'};
        const m=g.missions;
        if((m.hunts||0)<10||(m.catches||0)<5||(m.wins||0)<3)return {error:'Guild missions are not all complete yet. Use '+prefix+'guild missions to check progress.'};
        if(m.claimed)return {error:'Today’s guild mission reward has already been claimed.'};
        m.claimed=true;g.bank=(g.bank||0)+5000;g.xp=(g.xp||0)+500;
        while(g.level<10&&g.xp>=g.level*1000){g.xp-=g.level*1000;g.level++;}
        return {ok:true,level:g.level};
      });
      return reply(result.error||'🏆 Guild missions completed! +5,000 coins to the guild bank and +500 Guild XP. Guild level: '+result.level+'.');
    }

    if (action === 'missions') {
      const db=await readDatabase(),g=playerGuild(db,db.players?.[sender]);
      if(!g)return reply('Join a guild to view guild missions.');
      const date=new Date().toISOString().slice(0,10),m=g.missions?.date===date?g.missions:{};
      return reply('📜 *GUILD MISSIONS*\n━━━━━━━━━━━━━━━━\n1. Guild hunts: '+(m.hunts||0)+'/10\n2. Dragon captures: '+(m.catches||0)+'/5\n3. PvP victories: '+(m.wins||0)+'/3\n\nComplete all three objectives, then claim with '+prefix+'guild claim'.');
    }

    if (action === 'war') {
      const sub=(args[1]||'').toLowerCase(),guildName=args.slice(2).join(' ').trim();
      const result=await updateDatabase(db=>{
        const own=playerGuild(db,db.players?.[sender]);
        if(!own)return {error:'You must belong to a guild to participate in guild wars.'};
        if(sub==='challenge'){
          const enemy=guildByName(db,guildName);
          if(!canManage(own,sender))return {error:'Only the Leader or Co-Leaders can declare a guild war.'};
          if(!enemy||enemy.id===own.id)return {error:'Choose another existing guild.'};
          if(!canManage(enemy,enemy.leader))return {error:'Target guild has no available leadership.'};
          db.guildWars ||= {};
          if(Object.values(db.guildWars).some(w=>w.status==='active'||w.status==='pending'))return {error:'A guild war is already pending or active.'};
          const id='war_'+Date.now().toString(36);
          db.guildWars[id]={id,challenger:own.id,defender:enemy.id,status:'pending',challengedBy:sender,createdAt:new Date().toISOString(),scores:{[own.id]:0,[enemy.id]:0}};
          enemy.warInvite=id;return {ok:true,enemy:enemy.name};
        }
        if(sub==='accept'||sub==='reject'){
          const invite=own.warInvite,war=invite&&db.guildWars?.[invite];
          if(!war||war.status!=='pending'||war.defender!==own.id)return {error:'Your guild has no pending war invitation.'};
          if(own.leader!==sender)return {error:'Only the Guild Leader can accept or reject a war.'};
          war.status=sub==='accept'?'active':'rejected';war.startedAt=sub==='accept'?new Date().toISOString():null;delete own.warInvite;
          return {ok:true,enemy:db.guilds[war.challenger].name};
        }
        if(sub==='status'){
          const war=Object.values(db.guildWars||{}).find(w=>[w.challenger,w.defender].includes(own.id)&&['pending','active'].includes(w.status));
          return war?{war,own:own.id,enemyName:db.guilds[own.id===war.challenger?war.defender:war.challenger]?.name||'Unknown Guild'}:{error:'Your guild has no active or pending war.'};
        }
        if(sub==='end'){
          const war=Object.values(db.guildWars||{}).find(w=>[w.challenger,w.defender].includes(own.id)&&w.status==='active');
          if(!war||own.leader!==sender)return {error:'Only the Leader can end an active guild war.'};
          war.status='completed';war.endedAt=new Date().toISOString();
          const winner=war.scores[war.challenger]===war.scores[war.defender]?null:(war.scores[war.challenger]>war.scores[war.defender]?war.challenger:war.defender);
          if(winner){db.guilds[winner].warWins=(db.guilds[winner].warWins||0)+1;db.guilds[winner].bank=(db.guilds[winner].bank||0)+1000;}
          return {ok:true,winner:winner?db.guilds[winner].name:null};
        }
        return {error:'Use '+prefix+'guild war challenge <guild>, accept, reject, status or end.'};
      });
      if(result.error)return reply(result.error);
      if(sub==='status'&&result.war){const w=result.war;return reply('⚔️ *GUILD WAR*\n'+clean(result.enemyName)+'\nScore: '+(w.scores[w.challenger]||0)+' - '+(w.scores[w.defender]||0)+'\nStatus: '+w.status);}
      if(sub==='challenge')return reply('⚔️ War invitation sent to *'+result.enemy+'*. Its Leader can use '+prefix+'guild war accept or reject.');
      if(sub==='accept')return reply('⚔️ Guild war against *'+result.enemy+'* is now active.');
      if(sub==='reject')return reply('Guild war invitation rejected.');
      return reply(result.winner?'🏆 Guild war ended. Winner: *'+result.winner+'*.':'Guild war ended in a draw.');
    }

    return reply('🏰 *COCO GUILD COMMANDS*\n'+
      prefix+'guild create <name>\n'+prefix+'guild list\n'+prefix+'guild info [name]\n'+prefix+'guild join <name>\n'+prefix+'guild invite (reply/mention)\n'+prefix+'guild leave\n'+
      prefix+'guild promote|demote|kick (reply/mention)\n'+prefix+'guild transfer (reply/mention)\n'+prefix+'guild open|private\n'+
      prefix+'guild deposit <amount>\n'+prefix+'guild withdraw <amount>\n'+prefix+'guild upgrade\n'+prefix+'guild missions\n'+prefix+'guild claim\n'+
      prefix+'guild war challenge <name>|accept|reject|status|end\n'+prefix+'guild leaderboard');
  }
};
