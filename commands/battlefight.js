import {updateDatabase,readDatabase} from '../lib/database.js';
import {useMove} from '../lib/combat.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {pvpMove} from '../lib/pvp.js';
import {activeDragon} from '../lib/collection.js';
import {xpNeeded} from '../lib/progression.js';
import {ensureMoves,moveSlotLimit} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {groupId,world,touchBattle,touchBattleAfterAction,endBattle} from '../lib/world-events.js';
import {sendSeaEyeImage} from '../lib/sea-eye-images.js';
import {formatEyeBoost} from '../lib/sea-eyes.js';
import {card,safe as clean} from '../lib/theme.js';
import {attackText,damageText,missText,faintText,hpText,turnText,playerTag,reactionText,BATTLE_EMOTES,emoteText,randomEmote} from '../lib/battle-announcement.js';
import {recordTournamentWin,tournamentUpdateText} from '../lib/tournament.js';
import {recordGuildEvent,guildEventLines} from '../lib/guild-progression.js';
import {activeDungeonPartyRun,endDungeonParty} from '../lib/dungeon-parties.js';

export default {name:'battlefight',aliases:['fight','attack'],requiresStarter:true,description:'Use a move by slot number (dragons 1-4, Colossus 1-6)',async execute({sender,reply,args,prefix,message,sock}){
 const dbCheck=await readDatabase();const playerCheck=dbCheck.players?.[sender];const groupCheck=groupId(message?.key?.remoteJid),battleCheck=groupCheck&&world(dbCheck).battles[groupCheck];const inPvp=battleCheck?.kind==='pvp'&&[battleCheck.player,battleCheck.opponent].includes(sender);
 if(!playerCheck)return reply('Register first with '+prefix+'register.');
 if(!inPvp&&!playerCheck.activeEncounter&&!playerCheck.dungeonBattle){
  if(playerCheck.activeDungeon)return reply('🏰 You are inside '+playerCheck.activeDungeon+' Dungeon, but this floor has no enemy yet. Use '+prefix+'dungeon next, then '+prefix+'battlefight 1-4.');
  return reply('🐉 No active battle. Use '+prefix+'hunt or '+prefix+'dungeon next to begin.');
 }
 if(playerCheck?.pendingBattleSwitch&&!inPvp)return reply(card('DRAGON FAINTED',['🚨 Your active dragon has fainted!','🐉 Choose a healthy party dragon: '+prefix+'swap <1-6>','⏸️ The battle is paused until you switch.']));
 const bondMode=String(args[0]||'').toLowerCase()==='bond';
 const slot=bondMode?1:Number(args[0]);
 if(inPvp&&bondMode)return reply('✦ Bond Skill is not available in PvP. Use it in wild battles and raids.');
 const activeCheck=activeDragon(playerCheck);
 if(activeCheck)ensureMoves(activeCheck);
 const availableMoves=activeCheck?(colossusMoves(activeCheck)||activeCheck.moves||[]):[];
 const limit=activeCheck?moveSlotLimit(activeCheck):6;
 const maxSlot=activeCheck?Math.min(limit,availableMoves.length||limit):6;
 if(!bondMode&&(!Number.isInteger(slot)||slot<1||slot>maxSlot))return reply('🐉 Choose a move slot from 1 to '+maxSlot+', or use '+prefix+'battlefight bond for a Soulbound Bond Skill. See your moves with '+prefix+'battle fight.');
 const group=groupId(message.key.remoteJid);
 const requestedEmote=(args[1]||'').toLowerCase(),storedEmote=String(playerCheck.battleEmote||'').toLowerCase();
 const emoteKey=Object.hasOwn(BATTLE_EMOTES,requestedEmote)?requestedEmote:Object.hasOwn(BATTLE_EMOTES,storedEmote)?storedEmote:null;
 const emote=emoteKey?emoteText(emoteKey,activeCheck?.species):randomEmote(activeCheck?.species);
 const r=await updateDatabase(db=>{const p=db.players[sender];if(p.battleEmote)delete p.battleEmote;if(group&&world(db).battles[group]?.kind==='pvp'){const result=pvpMove(db,group,sender,slot);if(result.finished&&result.winner){const tournament=recordTournamentWin(db,group,result.winner);if(tournament)result.tournament=tournament;}return {...result,pvp:true};}const sharedRun=group?activeDungeonPartyRun(db,group,sender):null;if(group&&world(db).battles[group]?.player!==sender&&world(db).battles[group]&&!sharedRun)return {error:'Another player is battling in this group.'};if(group&&world(db).spawns[group]&&!world(db).battles[group])return {error:'Use '+prefix+'catch to begin battling the spawned dragon.'};if(group&&world(db).battles[group]?.kind==='raid')return {error:'A raid is running in this group. Use '+prefix+'raid attack instead.'};if(p.dungeonBattle?.kind==='dungeon-party'&&!sharedRun)return {error:'This is a shared dungeon battle. Use '+prefix+'battlefight in the WhatsApp group where the party started.'};if(p.dungeonBattle?.kind==='dungeon-party'&&p.dungeonBattle.runId!==sharedRun?.id)return {error:'The shared dungeon run could not be found. Ask the party leader to check the dungeon status.'};if(p.dungeonBattle){const run=sharedRun||null;const result=dungeonFight(p,slot,db,run,sender);if(result.coop&&Array.isArray(result.coopRewards)){for(const member of result.coopRewards)recordGuildEvent(db,member.playerId,result.boss?'dungeonBoss':'dungeonFloor');}else if(result.won)result.guildEvent=recordGuildEvent(db,sender,result.boss?'dungeonBoss':'dungeonFloor');if(group)touchBattleAfterAction(db,group,sender,result);if(result.coopFinished&&group)endDungeonParty(db,group,result.coopFailed?'failed':'completed',Boolean(result.coopKeepParty));else if(!run&&(result.won||result.lost)&&group)endBattle(db,group);return {...result,dungeon:true}}if(group&&world(db).battles[group]?.kind==='wild'&&!p.activeEncounter)return {error:'Begin the encounter with '+prefix+'catch.'};const result=useMove(p,slot,db,bondMode);if(result.won)result.guildEvent=recordGuildEvent(db,sender,'wildWin');if(group&&world(db).spawns[group]&&p.activeEncounter)world(db).spawns[group].hp=p.activeEncounter.hp;if(!result.error&&group)touchBattle(db,group,sender);if(group&&(result.won||result.lost||result.enemy?.lost))endBattle(db,group);return result});
 if(r.error)return reply('🐉 *BATTLE*\n'+r.error);
 const send=async(text,mentions=[sender])=>{if(!text)return;if(sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text,mentions},{quoted:message});return reply(text)};

 // PvP turn messages.
 if(r.pvp){
  const defenderJid=r.next||r.winner;
  const target=playerTag(defenderJid)+' *'+clean(r.defenderDragon||'Dragon')+'*';
  const lines=[turnText({attackerLabel:playerTag(sender),species:r.attackerDragon||'Dragon',move:r.move,targetLabel:target,missed:r.miss,damage:r.damage,emote,targetMaxHp:r.defenderMaxHp})];
  const defenderFainted=r.finished||r.needsSwap||Number(r.defenderHp)<=0;
  if(defenderFainted)lines.push(faintText(r.defenderDragon||'Dragon'),hpText(playerTag(defenderJid),r.defenderDragon||'Dragon',0,r.defenderMaxHp||0));
  else lines.push(hpText(playerTag(defenderJid),r.defenderDragon||'Dragon',r.defenderHp,r.defenderMaxHp||r.defenderHp));
  if(r.statusEffect)lines.push('✨ '+clean(r.statusEffect));
  let text=lines.join('\n');
  if(r.finished){
   await send(text,[sender,r.winner||defenderJid]);
   const winnerDb=await readDatabase(),winner=winnerDb.players?.[r.winner],tag=winner?.whatsappName||winner?.username||'PvP Champion',mention=r.winner;
   const body=[
    '👑 Victor: @'+mention.split('@')[0]+' ('+clean(tag)+')',
    '🐉 Champion dragon: *'+clean(r.winnerDragonName||'Dragon')+'*',
    '✨ Rider XP: +'+(r.reward?.xp||500),
    '📈 Dragon level: '+(r.winnerDragonLevel||1)+(r.winnerDragonLevels?.length?' (+'+r.winnerDragonLevels.length+' levels)':''),
    '🐉 Dragon XP: +'+(r.winnerDragonXpGain||0)+'  •  '+(r.winnerDragonXp||0)+'/'+xpNeeded(r.winnerDragonLevel||1)+' XP'+(r.winnerDragonTotalXp!==undefined?'  •  Lifetime: '+r.winnerDragonTotalXp+' XP':''),
    '🍓 Reward: +'+(r.reward?.coins||1000)+' Berries',
    '🏅 PvP wins: '+(winner?.pvpWins||1),
    r.bond?'💞 Bond: +'+r.bond.gain+' with '+clean(r.winnerDragonName||'Dragon')+' → '+r.bond.value+'/100 ('+r.bond.to+')'+(r.bond.tierUp?' • New bond tier!':''):'',
    r.reputation?.length?'🎖️ Reputation: '+r.reputation.map(x=>x.name+' +'+x.amount).join(', '):'',
    ...guildEventLines(r.guildEvent),
    '🎯 Move: '+clean(r.move||'Unknown'),
    '',
    '⚔️ '+(r.reason||'Victory confirmed!')
   ];
   if(r.tournament)body.push('',...tournamentUpdateText(r.tournament,prefix));
   const pvpMentions=[mention];
   if(r.tournament?.champion)pvpMentions.push(r.tournament.champion);
   if(r.tournament?.match)pvpMentions.push(r.tournament.match.a,r.tournament.match.b);
   return sock.sendMessage(message.key.remoteJid,{text:card('PVP VICTORY',body,'_'+(r.winnerDragonLevels?.length?'New moves may be waiting. Check with '+prefix+'moves.':'' )+'_'),mentions:pvpMentions},{quoted:message});
  }
  if(r.needsSwap){text+='\n🐉 They must switch with '+prefix+'swap <slot>.';return send(text,[sender,defenderJid]);}
  text+='\n⚔️ Next turn: '+playerTag(defenderJid)+' attacks.';
  return send(text,[sender,defenderJid]);
 }

 // Dungeon turn messages.
 if(r.dungeon){
  const dName=clean(r.dragonSpecies||'Your dragon'),pTag=playerTag(sender),eName=clean(r.enemyName||'Dungeon monster'),eLabel='*'+eName+'*'+(r.boss?' 👑':'');
  const blocks=[];
  if(r.move){
   const pl=[emote,attackText(pTag,dName,r.move,eLabel),r.miss?missText(pTag,dName):damageText(pTag,dName,Number(r.damage)||0,eLabel)];
   const reaction=reactionText({missed:r.miss,damage:r.damage,targetMaxHp:r.enemyMaxHp,effectiveness:r.effectiveness});if(reaction)pl.push(reaction);
   if(r.won||r.cleared||Number(r.enemyHp)<=0)pl.push(faintText(eName),hpText('',eName,0,r.enemyMaxHp||0));
   else pl.push(hpText('',eName,r.enemyHp,r.enemyMaxHp||r.enemyHp));
   blocks.push(pl.filter(Boolean).join('\n'));
  }
  if(r.enemyMove&&!(r.won||r.cleared)){
   const target=pTag+' *'+dName+'*';
   const el=[attackText('',eName,r.enemyMove,target),r.counterMiss?missText('',eName):damageText('',eName,Number(r.counter)||0,target)];
   const reaction=reactionText({missed:r.counterMiss,damage:r.counter,targetMaxHp:r.dragonMaxHp});if(reaction)el.push(reaction);
   if(Number(r.dragonHp)<=0)el.push(faintText(dName),hpText(pTag,dName,0,r.dragonMaxHp||0));
   else el.push(hpText(pTag,dName,r.dragonHp,r.dragonMaxHp||0));
   blocks.push(el.filter(Boolean).join('\n'));
  }
  const text=blocks.join('\n\n');
  if(r.cleared||r.won||r.lost)await send(text);
  if(r.coopFinished){
   const rewards=(r.coopRewards||[]).map(item=>'• *'+clean(item.name)+'*: +'+item.xp+' Rider XP, +'+item.coins+' Berries'+(item.reward?' · '+item.reward+' ×1':'') ).join('\n');
   if(r.coopFailed)return reply('✧ ═══ ◈ 𝐂𝐎-𝐎𝐏 𝐑𝐔𝐍 𝐅𝐀𝐈𝐋𝐄𝐃 ◈ ═══ ✧\n\nEvery participating rider has been defeated. The shared run has ended.\n\nThe party can regroup and enter again.');
   const leaderTag=r.leader?'@'+String(r.leader).split('@')[0]:'the party leader';
   const nextLine=r.cleared?'The expedition is complete.':'Party leader '+leaderTag+' must continue with '+prefix+'dungeon next.';
   const summary=(r.cleared?'✧ ═══ ◈ 𝐂𝐎-𝐎𝐏 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐋𝐄𝐀𝐑 ◈ ═══ ✧':'✧ ═══ ◈ 𝐂𝐎-𝐎𝐏 𝐅𝐋𝐎𝐎𝐑 𝐂𝐋𝐄𝐀𝐑 ◈ ═══ ✧')+'\n\n🏰 '+(r.cleared?'Gate boss defeated. The gate is sealed.':'Floor '+String(r.floor).padStart(2,'0')+' cleared together.')+'\n\n🎁 *INDIVIDUAL REWARD RECORDS*\n'+rewards+'\n\n'+nextLine;
   return send(summary,r.cleared?[]:[r.leader].filter(Boolean));
  }
  if(r.coopParticipantLost)return reply('💤 You have no healthy party dragons left and are out of this run. The other riders can continue the shared fight.');
  if(r.cleared)return send('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐎𝐍𝐂𝐋𝐔𝐒𝐈𝐎𝐍 ◈ ═══ ✧\n\n🏆 *FLOOR 15 BOSS DEFEATED*\n\n🌌 RIFT SEALED  /  ALL FLOORS CLEARED\n\n✨ RIDER XP  /  +'+r.xp+'\n🐉 DRAGON XP  /  +'+(r.dragonXpGain||0)+'\n🍓 DUNGEON BERRIES  /  +'+r.coins+'\n🎁 REWARD  /  '+r.reward+' ×1  +  XP MANUAL ×1'+(r.artifact?'\n🗿 ARTIFACT FOUND  /  '+r.artifact.artifact.icon+' '+r.artifact.artifact.name:'')+(r.bond?'\n💞 '+dName+' bond: +'+r.bond.gain+' → '+r.bond.value+'/100 ('+r.bond.to+')':'')+(r.reputation?.length?'\n🎖️ Reputation: '+r.reputation.map(x=>x.name+' +'+x.amount).join(', '):'')+(r.guildEvent?'\n'+guildEventLines(r.guildEvent).join('\n'):'')+'\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n⌬ HUNTER SYSTEM  /  CLEAR CONFIRMED\\n\\n@'+sender.split('@')[0]+' use '+prefix+'dungeon next to continue.');
  if(r.won)return send('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐕𝐈𝐂𝐓𝐎𝐑𝐘 ◈ ═══ ✧\n\n🏰 FLOOR  /  '+String(r.floor).padStart(2,'0')+' OF 15\n\n👾 *TARGET ELIMINATED*\n\nThe creature dissolves into fading mana. The dungeon falls silent, but only for a moment.\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n📦 𝐇𝐔𝐍𝐓𝐄𝐑 𝐑𝐄𝐖𝐀𝐑𝐃𝐒\n\n✨ RIDER XP  /  +'+r.xp+'\n🐉 DRAGON XP  /  +'+(r.dragonXpGain||0)+'\n🍓 DUNGEON BERRIES  /  +'+r.coins+'\n🔓 NEXT FLOOR  /  '+String(r.floor+1).padStart(2,'0')+' OF 15\n\n━━━━━━━━━━ ◈ ━━━━━━━━━━\n\n📡 DEEPER MANA DETECTED\n⚔️ '+prefix+'dungeon next  •  '+prefix+'dungeon status'+(r.bond?'\n💞 Bond: +'+r.bond.gain+' → '+r.bond.value+'/100 ('+r.bond.to+')':'')+(r.guildEvent?'\n'+guildEventLines(r.guildEvent).join('\n'):''));
  if(r.lost)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐅𝐀𝐋𝐋 ◈ ═══ ✧\n\n💤 *HUNTER PARTY DEFEATED*\n\n🌌 RIFT LINK  /  TERMINATED\n🌀 RUN STATUS  /  FAILED\n\n⌬ Return stronger. The gate remains.');
  if(r.needsSwitch)return send(text+'\n🐉 Choose a healthy dragon or Colossus: '+prefix+'swap <slot 1-6>');
  return send(text+'\n\n⌬ '+prefix+'battlefight 1-4  /  '+prefix+'swap <slot>');
 }

 // Wild dragon and Colossus turn messages.
 const own=activeDragon(dbCheck.players?.[sender]);
 const ownName=clean(r.dragonSpecies||own?.species||'Your dragon'),ownMaxHp=Number(r.dragonMaxHp??own?.maxHp)||0,pTag=playerTag(sender);
 const e=r.enemy||null;
 const colossus=Boolean(r.colossusLocation||r.eyeProgress||r.colossusReward);
 const enemyName=clean(r.enemyName||r.species||'Wild Dragon');
 const enemySpecies=colossus?enemyName:'Wild '+enemyName,enemyLabel='*'+enemySpecies+'*';
 const blocks=[];
 const enemyBlock=()=>{
  if(!e)return '';
  const target=pTag+' *'+ownName+'*';
  const lines=[attackText('',enemySpecies,e.move,target),e.miss?missText('',enemySpecies):damageText('',enemySpecies,Number(e.damage)||0,target)];
  const reaction=reactionText({missed:e.miss,damage:e.damage,targetMaxHp:ownMaxHp});if(reaction)lines.push(reaction);
  const hp=Math.max(0,Number(r.dragonHp??e.dragonHp)||0);
  if(hp<=0||e.exhausted)lines.push(faintText(ownName),hpText(pTag,ownName,0,ownMaxHp));
  else lines.push(hpText(pTag,ownName,hp,ownMaxHp));
  return lines.join('\n');
 };
 const playerBlock=()=>{
  const lines=[emote,attackText(pTag,ownName,r.move,enemyLabel),r.miss?missText(pTag,ownName):damageText(pTag,ownName,Number(r.damage)||0,enemyLabel)];
  const reaction=reactionText({missed:r.miss,damage:r.damage,targetMaxHp:Number(r.enemyMaxHp)||0,effectiveness:r.effectiveness});if(reaction)lines.push(reaction);
  if(r.statusEffect)lines.push('✨ '+clean(r.statusEffect));
  if(r.won||Number(r.enemyHp)<=0)lines.push(faintText(enemyName),hpText('',enemySpecies,0,Number(r.enemyMaxHp)||0));
  else lines.push(hpText('',enemySpecies,r.enemyHp,Number(r.enemyMaxHp)||Number(r.enemyHp)||0));
  return lines.filter(Boolean).join('\n');
 };
 const enemyFirst=Boolean(r.enemyFirst&&e),playerActed=r.playerActed!==false;
 if(enemyFirst)blocks.push(enemyBlock());
 if(playerActed)blocks.push(playerBlock());
 if(!enemyFirst&&e)blocks.push(enemyBlock());
 const text=blocks.filter(Boolean).join('\n\n');
 if(r.won&&r.colossusLocation){
  await send(text);
  const eye=r.eyeProgress?.awarded?.[0];const eyeText=eye?'\n👁️ SEA EYE ACQUIRED: '+eye.name+'  •  '+eye.power:'\n👁️ LINKED SEA EYE: ALREADY SECURED';
  const boostText=formatEyeBoost(r.eyeProgress?.eyeBoost);
  const caption='✧ 𝐂𝐎𝐋𝐎𝐒𝐒𝐔𝐒 𝐃𝐄𝐅𝐄𝐀𝐓𝐄𝐃 ✧\n\n🌌 *'+r.species+'*\n\n✨ RIDER XP  /  +'+r.xp+'\n🐉 DRAGON XP  /  +'+(r.dragonXpGain||0)+'\n🍓 BATTLE BERRIES  /  +'+r.coins+'\n⚔️ FINAL MOVE  /  '+clean(r.move||'Unknown')+'\n🎁 REWARD  /  '+(r.colossusReward?.item||'ancientscale')+' ×1  +  XP MANUAL ×2'+(r.artifact?'\n🗿 ARTIFACT FOUND  /  '+r.artifact.artifact.icon+' '+r.artifact.artifact.name:'')+eyeText+(boostText?'\n\n'+boostText:'')+'\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n⌬ COLLECTION DATA  /  '+prefix+'eyes';
  if(eye)return sendSeaEyeImage(sock,message.key.remoteJid,eye,caption,message);
  return reply(caption);
 }
 if(r.won){
  await send(text);
  const effect=r.effectiveness==='super effective'?'🔥 SUPER EFFECTIVE!':r.effectiveness==='not very effective'?'🛡️ RESISTED':'⚔️ Neutral impact';
  return reply(card('VICTORY',[
   '🐉 *'+clean(r.species)+'* was defeated!',
   '💥 Damage: '+(r.miss?'MISS':r.damage+' DAMAGE')+'  •  '+effect,
   '🎯 Move: '+clean(r.move||'Unknown'),
   r.lucky?'🍀 *LUCKY SPAWN!* Double XP and Berries applied.':'',
   '',
   '✨ Rider XP: +'+r.xp+'  •  🍓 Berries: +'+r.coins,
   '🐉 Dragon XP: +'+(r.dragonXpGain??0)+(r.dragonTotalXp!==undefined?'  •  Lifetime: '+r.dragonTotalXp+' XP':''),
   r.levelUps?'📈 *'+ownName+'* grew to Lv '+r.dragonLevel+' (+'+r.levelUps+' levels)!\n💪 HP • ATK • DEF • SPD increased.':'',
   '📈 Level '+r.dragonLevel+'  •  '+r.dragonXp+'/'+xpNeeded(r.dragonLevel)+' XP  ('+Math.max(0,xpNeeded(r.dragonLevel)-(r.dragonXp||0))+' to next)',
   r.milestones.length?'📜 New technique scroll unlocked at Lv '+r.milestones.join(', ')+'! Check the next message.':'',
   r.bond?'💞 Bond: +'+r.bond.gain+' with '+ownName+' → '+r.bond.value+'/100 ('+r.bond.to+')'+(r.bond.tierUp?' • New bond tier!':''):'',
   r.reputation?.length?'🎖️ Reputation: '+r.reputation.map(x=>x.name+' +'+x.amount).join(', '):'',
   r.bondSkill?'✦ Bond Skill: '+clean(r.bondSkill):'',
   r.soulDrop?'🌟 Soul Fragment: '+r.soulDrop.icon+' '+clean(r.soulDrop.name)+' ×'+r.soulDrop.count+(r.soulDrop.unlockedSecret?'  •  🔓 Secret evolution unlocked!':''):'',
   r.nemesisOutcome?r.nemesisOutcome.line:'',
   r.nemesisAppeared?'💢 '+clean(r.nemesisAppeared.nemesis.species)+' survived and became your Nemesis!':'',
   r.corruption?'🟣 Corruption: '+r.corruption.value+'/100'+(r.corruption.corrupted?' — CORRUPTED':'')+(r.corruption.mutation?' ('+r.corruption.mutation.icon+' '+r.corruption.mutation.name+')':''):'',
   r.fusionCore?'🧪 Found: '+r.fusionCore.name+' ×1':'',
   r.voidCrystal?'🧪 Found: '+r.voidCrystal.name+' ×1':'',
   ...guildEventLines(r.guildEvent),
   '',
   '🎯 Catch it: '+prefix+'capture masternet  •  🕊️ Let it go: '+prefix+'capture release'
  ],'_Catch it with a capture item, or let it go with '+prefix+'capture release._'));
 }
 if(r.lost||r.enemy?.lost){
  await send(text);
  return reply(card('DEFEAT',['💀 Your whole party has fallen.','🌲 The wild battle has ended.','✨ Rider XP: +'+(r.enemy?.xp||0),'🐉 Dragon XP: +'+(r.enemy?.dragonXpGain||0)+(r.enemy?.dragonLevel?'  •  Level '+r.enemy.dragonLevel+'  •  '+(r.enemy.dragonXp||0)+'/'+xpNeeded(r.enemy.dragonLevel)+' XP':''),'😴 Recover with '+prefix+'rest.']));
 }
 if(r.needsSwitch)return send(text+'\n🐉 Choose a healthy dragon or Colossus: '+prefix+'swap <slot 1-6>');
 return send(text+'\n\n⌬ '+prefix+'battlefight <1-4>  •  '+prefix+'swap <slot>  •  '+prefix+'flee');
}
};
