import {readDatabase,updateDatabase} from '../lib/database.js';
import {groupId} from '../lib/world-events.js';
import {RAID_BOSSES,RAID_MAX_RIDERS,RAID_MATERIALS,findRaidBoss,raidStart,raidJoin,raidBegin,raidAttack,raidLeave,raidStatus,raidProfile} from '../lib/raids.js';
import {guildEventLines} from '../lib/guild-progression.js';
import {sendRaidBossImage} from '../lib/raid-images.js';

const tag=jid=>'@'+String(jid||'').split('@')[0];
const bossTable=()=>Object.values(RAID_BOSSES).map(b=>b.icon+' *'+b.name+'* — Lv '+b.level+' • '+b.hp.toLocaleString('en-US')+' HP • '+b.phases+' phases\n   Drop: '+(RAID_MATERIALS[b.material]||b.material));

export default {name:'raid',aliases:['raids'],requiresStarter:true,description:'Team up with other riders against a huge raid boss',async execute({sender,reply,args,prefix,message,sock}){
 const action=String(args[0]||'help').toLowerCase(),tail=args.slice(1),group=groupId(message?.key?.remoteJid);
 if(action==='help'||action==='bosses'){
  return reply([
   '🐉 *DRAGON RAIDS*',
   '',
   'Up to '+RAID_MAX_RIDERS+' riders share one boss HP pool. The boss has phases and hits back after each attack.',
   '',
   '*Commands*',
   '• '+prefix+'raid start <boss>  · Open a raid lobby in this group',
   '• '+prefix+'raid join  · Join the open lobby',
   '• '+prefix+'raid begin  · Leader starts the fight',
   '• '+prefix+'raid attack <1-4|bond>  · Attack on your turn',
   '• '+prefix+'raid status  · Shared HP, phase, turn and damage',
   '• '+prefix+'raid leave  · Leave a lobby before the fight',
   '• '+prefix+'raid rewards  · Boss drops and your raid record',
   '',
   '*Raid bosses*',
   ...bossTable(),
   '',
   '_Rewards follow damage share: Berries, a rare material (top damage always gets one), Reputation, Bond and Guild XP._'
  ].join('\n'));
 }
 if(action==='rewards'){
  const db=await readDatabase(),profile=raidProfile(db,sender);
  return reply([
   '🏆 *RAID REWARDS*',
   '',
   ...bossTable(),
   '',
   '📊 Your raid record',
   '• Raid wins: '+profile.wins,
   '• Total damage dealt: '+profile.damage.toLocaleString('en-US'),
   '',
   'Rewards on victory:',
   '• Berries: your share of the boss pool',
   '• Rare material: top damage always gets one, other riders have a '+40+'% chance',
   '• Reputation: Hunter +4, Rider +3',
   '• Bond: +3 for your active dragon',
   '• Guild: +50 Guild XP for your guild'
  ].join('\n'));
 }
 if(!group)return reply('🐉 Raids run inside a WhatsApp group. Add COCO to a group and try again.');
 const send=(text,mentions=[])=>sock?.sendMessage?sock.sendMessage(message.key.remoteJid,{text,mentions},{quoted:message}):reply(text);
 if(action==='start'){
  const query=tail.join(' ').trim();
  if(!query)return reply('Usage: '+prefix+'raid start <boss>\nBosses: '+Object.values(RAID_BOSSES).map(b=>b.name).join(', '));
  const r=await updateDatabase(db=>raidStart(db,group,sender,query));
  if(r.error)return reply('🐉 *RAID* \n'+r.error);
  return sendRaidBossImage(sock,message,r.boss.id,[
   '✧ ═══ ◈ 𝐑𝐀𝐈𝐃 𝐋𝐎𝐁𝐁𝐘 ◈ ═══ ✧',
   '',
   r.boss.icon+' *'+r.boss.name+'* — Lv '+r.boss.level,
   '❤️ HP: '+r.boss.hp.toLocaleString('en-US'),
   '🌀 Phases: '+r.boss.phases,
   '🎁 Drop: '+(RAID_MATERIALS[r.boss.material]||r.boss.material),
   '',
   '👥 Riders: 1/'+RAID_MAX_RIDERS+'  •  Leader: '+tag(sender),
   '',
   '📨 Friends join with: '+prefix+'raid join',
   '⚔️ Leader starts with: '+prefix+'raid begin',
   '_The lobby closes in 3 minutes._'
  ].join('\n'),reply,[sender]);
 }
 if(action==='join'){
  const r=await updateDatabase(db=>raidJoin(db,group,sender));
  if(r.error)return reply('🐉 *RAID* \n'+r.error);
  return reply('🐉 You joined the raid against *'+r.bossName+'*. Riders: '+r.count+'/'+RAID_MAX_RIDERS+'.\nWait for the leader to use '+prefix+'raid begin.');
 }
 if(action==='begin'){
  const r=await updateDatabase(db=>raidBegin(db,group,sender));
  if(r.error)return reply('🐉 *RAID* \n'+r.error);
  return send([
   '✧ ═══ ◈ 𝐑𝐀𝐈𝐃 𝐁𝐄𝐆𝐈𝐍𝐒 ◈ ═══ ✧',
   '',
   '🐉 *'+r.bossName+'* awakens!',
   '❤️ HP: '+r.hp.toLocaleString('en-US')+'/'+r.maxHp.toLocaleString('en-US'),
   '👥 Riders: '+r.order.map(tag).join(', '),
   '',
   '⚔️ Turn order: '+tag(r.order[0])+' attacks first.',
   'Use: '+prefix+'raid attack <1-4|bond>'
  ].join('\n'),r.order);
 }
 if(action==='status'){
  const db=await readDatabase(),s=raidStatus(db,group);
  if(!s)return reply('🐉 No raid is running in this group. Start one with '+prefix+'raid start <boss>.');
  const bar='█'.repeat(Math.round((s.hp/s.maxHp)*10))+'░'.repeat(10-Math.round((s.hp/s.maxHp)*10));
  const body=[
   '🐉 *RAID: '+s.bossName+'*',
   '❤️ HP: '+s.hp.toLocaleString('en-US')+'/'+s.maxHp.toLocaleString('en-US')+' '+bar,
   '🌀 Phase: '+s.phase+'/'+s.phaseCount+(s.state==='lobby'?'  •  🕓 Lobby':'  •  Round '+s.round),
   '',
   '*Riders*',
   ...s.rows.map(r=>'👤 '+r.name+' — '+r.damage.toLocaleString('en-US')+' damage ('+Math.round((r.damage/s.totalDamage)*100)+'%)'),
   '',
   s.state==='lobby'?'⚔️ Leader starts with '+prefix+'raid begin':'🎯 Next turn: '+tag(s.turn)+' — '+prefix+'raid attack <1-4|bond>'
  ];
  return send(body.join('\n'),s.order);
 }
 if(action==='leave'){
  const r=await updateDatabase(db=>raidLeave(db,group,sender));
  if(r.error)return reply('🐉 *RAID* \n'+r.error);
  if(r.cancelled)return reply('🏰 The raid lobby was closed because no riders remain.');
  return reply('🚪 You left the raid lobby. Riders: '+r.count+'/'+RAID_MAX_RIDERS+'.');
 }
 if(action==='attack'||action==='hit'||action==='strike'){
  const choice=String(tail[0]||'1').toLowerCase();
  const r=await updateDatabase(db=>raidAttack(db,group,sender,choice));
  if(r.error)return reply('🐉 *RAID* \n'+r.error);
  const lines=[];
  if(r.won){
   const lines2=[
    '✧ ═══ ◈ 𝐑𝐀𝐈𝐃 𝐕𝐈𝐂𝐓𝐎𝐑𝐘 ◈ ═══ ✧',
    '',
    '🏆 *'+r.bossName+'* is defeated!',
    '💥 Total damage: '+r.totalDamage.toLocaleString('en-US'),
    '',
    '*Rewards by damage share*',
    ...r.rewards.map(x=>{
     const parts=['🍓 '+x.coins.toLocaleString('en-US')+' Berries'];
     if(x.material)parts.push('🎁 '+x.material.name);
     if(x.riderXp)parts.push('✨ +'+x.riderXp+' Rider XP');
     if(x.bond)parts.push('💞 Bond +'+x.bond.gain);
     return '👤 '+tag(x.id)+' — '+x.damage.toLocaleString('en-US')+' dmg ('+x.share+'%)'+(x.top?' 🥇':'')+'\n   '+parts.join('  •  ');
    }),
    '',
    '🎖️ Reputation: Hunter +4, Rider +3 for every rider'
   ];
   for(const x of r.rewards)lines2.push(...guildEventLines(x.guild));
   return send(lines2.join('\n'),r.rewards.map(x=>x.id));
  }
  lines.push('💥 '+tag(sender)+' used *'+r.move+'*'+(r.bondSkill?' ✦ BOND SKILL':'')+'!');
  lines.push(r.miss?'🌀 The attack missed!':'⚔️ Damage: '+r.damage.toLocaleString('en-US'));
  if(r.phaseUp)lines.push('🌀 *Phase '+r.phase+'!* '+r.bossName+' changes its attack pattern.');
  lines.push('❤️ '+r.bossName+' HP: '+r.hp.toLocaleString('en-US')+'/'+r.maxHp.toLocaleString('en-US')+'  •  Phase '+r.phase+'/'+r.phaseCount);
  lines.push('🛡️ '+r.bossName+' used *'+r.counter.move+'*: '+r.counter.damage+' damage to *'+r.dragonSpecies+'*');
  if(r.fainted)lines.push('💀 *'+r.dragonSpecies+'* fainted! @'+sender.split('@')[0]+' switch to a healthy dragon with '+prefix+'swap <slot> before your next turn. Healing is locked for the rest of this raid.');
  else lines.push('❤️ '+r.dragonSpecies+' HP: '+r.dragonHp+'/'+r.dragonMaxHp);
  lines.push('');
  lines.push('🎯 Next turn: '+tag(r.nextPlayer)+' — '+prefix+'raid attack <1-4|bond>');
  return send(lines.join('\n'),[sender,r.nextPlayer].filter(Boolean));
 }
 return reply('Unknown raid action. Use '+prefix+'raid for the guide.');
}};
