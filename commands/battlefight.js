import {updateDatabase,readDatabase} from '../lib/database.js';
import {useMove} from '../lib/combat.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {pvpMove} from '../lib/pvp.js';
import {activeDragon} from '../lib/collection.js';
import {xpNeeded} from '../lib/progression.js';
import {ensureMoves,moveSlotLimit} from '../lib/moves.js';
import {colossusMoves,isColossusEntity} from '../lib/colossus-moves.js';
import {groupId,world,touchBattle,touchBattleAfterAction,endBattle} from '../lib/world-events.js';
import {sendSeaEyeImage} from '../lib/sea-eye-images.js';
import {formatEyeBoost} from '../lib/sea-eyes.js';
import {card,safe as clean} from '../lib/theme.js';
const hpBar=(hp,max)=>{const n=Math.max(0,Math.min(10,Math.round((Number(hp)||0)/Math.max(1,Number(max)||1)*10)));return '▰'.repeat(n)+'▱'.repeat(10-n)};

export default {name:'battlefight',aliases:['fight','attack'],requiresStarter:true,description:'Use a move by slot number (dragons 1-4, Colossus 1-6)',async execute({sender,reply,args,prefix,message,sock}){
 const dbCheck=await readDatabase();const playerCheck=dbCheck.players?.[sender];const groupCheck=groupId(message?.key?.remoteJid),battleCheck=groupCheck&&world(dbCheck).battles[groupCheck];const inPvp=battleCheck?.kind==='pvp'&&[battleCheck.player,battleCheck.opponent].includes(sender);
 if(!playerCheck)return reply('Register first with '+prefix+'register.');
 if(!inPvp&&!playerCheck.activeEncounter&&!playerCheck.dungeonBattle){
  if(playerCheck.activeDungeon)return reply('🏰 You are inside '+playerCheck.activeDungeon+' Dungeon, but this floor has no enemy yet. Use '+prefix+'dungeon next, then '+prefix+'battlefight 1-4.');
  return reply('🐉 No active battle. Use '+prefix+'hunt or '+prefix+'dungeon next to begin.');
 }
 if(playerCheck?.pendingBattleSwitch&&!inPvp)return reply(card('DRAGON FAINTED',['🚨 Your active dragon has fainted!','🐉 Choose a healthy party dragon: '+prefix+'swap <1-6>','⏸️ The battle is paused until you switch.']));
 const slot=Number(args[0]);
 const activeCheck=activeDragon(playerCheck);
 if(activeCheck)ensureMoves(activeCheck);
 const availableMoves=activeCheck?(colossusMoves(activeCheck)||activeCheck.moves||[]):[];
 const limit=activeCheck?moveSlotLimit(activeCheck):6;
 const maxSlot=activeCheck?Math.min(limit,availableMoves.length||limit):6;
 if(!Number.isInteger(slot)||slot<1||slot>maxSlot)return reply('🐉 Choose a move slot from 1 to '+maxSlot+'. See your moves with '+prefix+'battle fight.');
 const group=groupId(message.key.remoteJid);
 const r=await updateDatabase(db=>{const p=db.players[sender];if(group&&world(db).battles[group]?.kind==='pvp')return {...pvpMove(db,group,sender,slot),pvp:true};if(group&&world(db).battles[group]?.player!==sender&&world(db).battles[group])return {error:'Another player is battling in this group.'};if(group&&world(db).spawns[group]&&!world(db).battles[group])return {error:'Use '+prefix+'catch to begin battling the spawned dragon.'};if(p.dungeonBattle){const result=dungeonFight(p,slot);if(group)touchBattleAfterAction(db,group,sender,result);if((result.won||result.lost)&&group)endBattle(db,group);return {...result,dungeon:true}}if(group&&world(db).battles[group]?.kind==='wild'&&!p.activeEncounter)return {error:'Begin the encounter with '+prefix+'catch.'};const result=useMove(p,slot);if(group&&world(db).spawns[group]&&p.activeEncounter)world(db).spawns[group].hp=p.activeEncounter.hp;if(!result.error&&group)touchBattle(db,group,sender);if(group&&(result.won||result.lost||result.enemy?.lost))endBattle(db,group);return result});
 if(r.error)return reply('🐉 *BATTLE*\n'+r.error);
 if(r.needsSwitch)return reply(card('DRAGON FAINTED',['🚨 *'+(r.dragonSpecies||'Your dragon')+'* has fainted!','❤️ HP: '+(r.dragonHp??0),'🐉 Choose a healthy dragon or Colossus: '+prefix+'swap <slot 1-6>','⏸️ The battle is paused until you switch.']));
 if(r.pvp&&r.finished){
  const winnerDb=await readDatabase(),winner=winnerDb.players?.[r.winner],tag=winner?.whatsappName||winner?.username||'PvP Champion',mention=r.winner;
  const body=[
   '👑 Victor: @'+mention.split('@')[0]+' ('+clean(tag)+')',
   '🐉 Champion dragon: *'+clean(r.winnerDragonName||'Dragon')+'*',
   '✨ Rider XP: +'+(r.reward?.xp||500),
   '📈 Dragon level: '+(r.winnerDragonLevel||1)+(r.winnerDragonLevels?.length?' (+'+r.winnerDragonLevels.length+' levels)':''),
   '📊 Dragon XP: '+(r.winnerDragonXp||0)+'/'+xpNeeded(r.winnerDragonLevel||1),
   '🪙 Reward: +'+(r.reward?.coins||1000)+' Berries',
   '🏅 PvP wins: '+(winner?.pvpWins||1),
   '',
   '⚔️ '+(r.reason||'Victory confirmed!')
  ];
  return sock.sendMessage(message.key.remoteJid,{text:card('PVP VICTORY',body,'_'+(r.winnerDragonLevels?.length?'New moves may be waiting. Check with '+prefix+'moves.':'' )+'_'),mentions:[mention]},{quoted:message});
 }
 if(r.pvp)return reply(card('DUEL TURN',[
  '🐉 *'+clean(r.attackerDragon||'Your dragon')+'* used *'+clean(r.move)+'*',
  r.description?'📜 '+r.description:'',
  '🎯 Accuracy: '+r.accuracy+'%  •  🔋 PP: '+(r.ppRemaining??'—'),
  r.miss?'💨 *MISSED!* No damage.':'💥 *Damage: '+r.damage+'*',
  '',
  '🩸 Opponent: *'+clean(r.defenderDragon||'Dragon')+'*  '+(r.defenderHp??0)+'/'+(r.defenderMaxHp??0)+' HP',
  hpBar(r.defenderHp,r.defenderMaxHp||r.defenderHp),
  r.needsSwap?'🚨 Opponent dragon fainted! They must use '+prefix+'battle switch <slot>.':'⚔️ Next turn: opponent attacks.'
 ],'⏩ On your next turn: '+prefix+'battlefight 1-'+(r.maxSlots||4)));
 if(r.dungeon){
  if(r.needsSwitch)return reply(card('DRAGON FAINTED',['🌌 *'+(r.dragonSpecies||'Your dragon')+'* has fainted!','🐉 Choose a healthy dragon or Colossus: '+prefix+'swap <slot 1-6>','⏸️ Dungeon battle paused.']));
  if(r.cleared)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐎𝐍𝐂𝐋𝐔𝐒𝐈𝐎𝐍 ◈ ═══ ✧\n\n🏆 *FLOOR 15 BOSS DEFEATED*\n\n🌌 RIFT SEALED  /  ALL FLOORS CLEARED\n\n✨ EXPERIENCE  /  +'+r.xp+' XP\n🪙 DUNGEON COINS  /  +'+r.coins+'\n🎁 REWARD  /  '+r.reward+' ×1  +  XP MANUAL ×1\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n⌬ HUNTER SYSTEM  /  CLEAR CONFIRMED');
  if(r.won)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐕𝐈𝐂𝐓𝐎𝐑𝐘 ◈ ═══ ✧\n\n🏰 FLOOR  /  '+String(r.floor).padStart(2,'0')+' OF 15\n\n👾 *TARGET ELIMINATED*\n\nThe creature dissolves into fading mana. The dungeon falls silent, but only for a moment.\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n📦 𝐇𝐔𝐍𝐓𝐄𝐑 𝐑𝐄𝐖𝐀𝐑𝐃𝐒\n\n✨ EXPERIENCE  /  +'+r.xp+' XP\n🪙 DUNGEON COINS  /  +'+r.coins+'\n🔓 NEXT FLOOR  /  '+String(r.floor+1).padStart(2,'0')+' OF 15\n\n━━━━━━━━━━ ◈ ━━━━━━━━━━\n\n📡 DEEPER MANA DETECTED\n⚔️ '+prefix+'dungeon next  •  '+prefix+'dungeon status');
  if(r.lost)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐅𝐀𝐋𝐋 ◈ ═══ ✧\n\n💤 *HUNTER PARTY DEFEATED*\n\n🌌 RIFT LINK  /  TERMINATED\n🌀 RUN STATUS  /  FAILED\n\n⌬ Return stronger. The gate remains.');
  return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐎𝐌𝐁𝐀𝐓 ◈ ═══ ✧\n\n🐉 TECHNIQUE  /  '+clean(r.move)+'\n'+(r.description?'📜 '+r.description+'\n':'')+'🎯 ACCURACY  /  '+r.accuracy+'%\n🔋 PP LEFT  /  '+(r.ppRemaining??'—')+'\n'+(r.miss?'💨 *ATTACK MISSED!*\n🐉 YOUR STRIKE  /  0 DAMAGE':'🐉 YOUR STRIKE  /  '+r.damage+' DAMAGE\n👾 ENEMY VITALS  /  '+r.enemyHp+' HP\n\n'+(r.specialTriggered?'👑 *BOSS SPECIAL TECHNIQUE ACTIVATED!*\n⚡ '+clean(r.enemyMove)+'\n'+(r.specialDescription?clean(r.specialDescription)+'\n':''):'')+'⚔️ HOSTILE TECHNIQUE  /  '+(r.enemyMove?clean(r.enemyMove):'COUNTERATTACK')+'\n'+(r.counterMiss?'💨 ENEMY ATTACK  /  MISSED':'💢 INCOMING DAMAGE  /  '+r.counter))+'🐉 YOUR DRAGON  /  '+(r.dragonHp??'—')+'/'+(r.dragonMaxHp??'—')+' HP\n\n⌬ '+prefix+'battlefight 1-4  /  '+prefix+'swap <slot>');
 }
 const own=activeDragon(dbCheck.players?.[sender]);const ownName=r.dragonSpecies||own?.species||'Your dragon';const ownHp=r.dragonHp??own?.hp??'—';const ownMaxHp=r.dragonMaxHp??own?.maxHp??'—';const first=r.enemyFirst?'⚡ The wild dragon struck first!':'⚡ Your dragon seized the first strike!',hit=r.miss?'MISS':r.damage+' DAMAGE',effect=r.miss?'No hit registered.':r.effectiveness==='super effective'?'🔥 SUPER EFFECTIVE!':r.effectiveness==='not very effective'?'🛡️ RESISTED':'⚔️ Neutral impact';
 if(r.won&&r.colossusLocation){
  const eye=r.eyeProgress?.awarded?.[0];const eyeText=eye?'\n👁️ SEA EYE ACQUIRED: '+eye.name+'  •  '+eye.power:'\n👁️ LINKED SEA EYE: ALREADY SECURED';
  const boostText=formatEyeBoost(r.eyeProgress?.eyeBoost);
  const caption='✧ 𝐂𝐎𝐋𝐎𝐒𝐒𝐔𝐒 𝐃𝐄𝐅𝐄𝐀𝐓𝐄𝐃 ✧\n\n🌌 *'+r.species+'*\n\n✨ EXPERIENCE  /  +'+r.xp+' XP\n🪙 BATTLE COINS  /  +'+r.coins+'\n🎁 REWARD  /  '+(r.colossusReward?.item||'ancientscale')+' ×1  +  XP MANUAL ×2'+eyeText+(boostText?'\n\n'+boostText:'')+'\n\n━━━━━━━━━━ ✦ ━━━━━━━━━━\n\n⌬ COLLECTION DATA  /  '+prefix+'eyes';
  if(eye)return sendSeaEyeImage(sock,message.key.remoteJid,eye,caption,message);
  return reply(caption);
 }
 if(r.won)return reply(card('VICTORY',[
  '🐉 *'+clean(r.species)+'* was defeated!',
  '⚔️ *'+clean(ownName)+'* used *'+clean(r.move)+'*',
  r.moveDescription?'📜 '+r.moveDescription:'',
  '💥 Damage: '+hit+'  •  '+effect,
  '',
  '✨ XP: +'+r.xp+'  •  🪙 Coins: +'+r.coins,
  r.levelUps?'📈 *'+clean(ownName)+'* grew to Lv '+r.dragonLevel+' (+'+r.levelUps+' levels)!\n💪 HP • ATK • DEF • SPD increased.':'📈 Level '+r.dragonLevel+'  •  '+r.dragonXp+'/'+xpNeeded(r.dragonLevel)+' XP  ('+r.dragonXpToNext+' to next)',
  r.milestones.length?'📜 New technique scroll unlocked at Lv '+r.milestones.join(', ')+'! Check the next message.':'',
  '',
  '🎯 Capture it: '+prefix+'capture masternet'
 ],'_Use a capture item to recruit this dragon._'));
 if(r.lost)return reply(card('DEFEAT',['💀 Your whole party has fallen.','🌲 The wild battle has ended.','✨ You still gained '+(r.enemy?.xp||0)+' XP.','😴 Recover with '+prefix+'rest.']));
 if(r.enemy?.lost)return reply(card('DEFEAT',['💀 Your party has no active dragon left.','✨ You still gained '+r.enemy.xp+' XP.','😴 Recover with '+prefix+'rest.']));
 const enemy=r.enemy||{};
 return reply(card('DRAGON COMBAT',[
  first,
  '',
  '⚔️ *YOUR DRAGON*: '+clean(ownName),
  '🐉 Technique: *'+clean(r.move)+'*',
  r.moveDescription?'📜 '+r.moveDescription:'',
  '🎯 Accuracy: '+r.accuracy+'%  •  🔋 PP: '+(r.ppRemaining??'—'),
  '💥 Damage: '+hit+'  •  '+effect,
  '',
  '👾 *WILD '+clean(enemy.species||'Dragon')+'*',
  '✦ Enemy move: '+clean(enemy.move||'Unknown technique'),
  enemy.miss?'💨 Enemy attack missed':'💢 Incoming damage: '+enemy.damage,
  '❤️ Enemy HP: '+r.enemyHp+'  '+hpBar(r.enemyHp,r.enemy?.maxHp||r.enemyHp),
  '',
  '🐉 Your dragon HP: '+ownHp+'/'+ownMaxHp,
  hpBar(ownHp,ownMaxHp),
  '',
  '⌬ '+prefix+'battlefight <1-4>  •  '+prefix+'swap <slot>  •  '+prefix+'flee'
 ]));
}
};
