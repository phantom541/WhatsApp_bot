import {updateDatabase,readDatabase} from '../lib/database.js';
import {useMove} from '../lib/combat.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {pvpMove} from '../lib/pvp.js';
import {activeDragon} from '../lib/collection.js';
import {xpNeeded} from '../lib/progression.js';
import {ensureMoves} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {sendSeaEyeImage} from '../lib/sea-eye-images.js';
const clean=s=>String(s||'Unknown').replace(/[\u0000-\u001F*_~`]/g,'');
const hpBar=(hp,max)=>{const n=Math.max(0,Math.min(10,Math.round((Number(hp)||0)/Math.max(1,Number(max)||1)*10)));return '▰'.repeat(n)+'▱'.repeat(10-n)};
export default {name:'battlefight',requiresStarter:true,description:'Use a move by slot number',async execute({sender,reply,args,prefix,message,sock}){
 const dbCheck=await readDatabase();const playerCheck=dbCheck.players?.[sender];const groupCheck=groupId(message?.key?.remoteJid),battleCheck=groupCheck&&world(dbCheck).battles[groupCheck];const inPvp=battleCheck?.kind==='pvp'&&[battleCheck.player,battleCheck.opponent].includes(sender);if(!playerCheck||(!inPvp&&!playerCheck.activeEncounter&&!playerCheck.dungeonBattle))return reply('⛔ No active battle. Battle commands can only be used during an encounter.');
 if(playerCheck?.pendingBattleSwitch&&!inPvp)return reply('🚨 *YOUR DRAGON HAS FAINTED!*\\n\\n🐉 Choose a healthy replacement from your party.\\n⌬ Use '+prefix+'swap <party slot 1-6>.\\n⏸️ The wild battle is paused until you switch.');
 const slot=Number(args[0]);const activeCheck=activeDragon(playerCheck);const availableMoves=activeCheck?(colossusMoves(activeCheck)||(ensureMoves(activeCheck),activeCheck.moves||[])):[];const maxSlot=availableMoves.length;if(!Number.isInteger(slot)||slot<1||slot>maxSlot)return reply('Choose a technique slot from 1 to '+maxSlot+'. View your loadout with '+prefix+'battle fight.');
 const group=groupId(message.key.remoteJid);
 const r=await updateDatabase(db=>{const p=db.players[sender];if(group&&world(db).battles[group]?.kind==='pvp')return {...pvpMove(db,group,sender,slot),pvp:true};if(group&&world(db).battles[group]?.player!==sender&&world(db).battles[group])return {error:'Another player is battling in this group.'};if(group&&world(db).spawns[group]&&!world(db).battles[group])return {error:'Use '+prefix+'catch to begin battling the spawned dragon.'};if(group&&world(db).battles[group])touchBattle(db,group,sender);if(p.dungeonBattle){const result=dungeonFight(p,slot);if((result.won||result.lost)&&group)endBattle(db,group);return {...result,dungeon:true}}if(group&&world(db).battles[group]?.kind==='wild'&&!p.activeEncounter)return {error:'Begin the encounter with '+prefix+'catch.'};const result=useMove(p,slot);if(group&&world(db).spawns[group]&&p.activeEncounter)world(db).spawns[group].hp=p.activeEncounter.hp;if(group&&(result.won||result.enemy?.lost))endBattle(db,group);return result});
 if(r.error)return reply(r.error);
 if(r.needsSwitch)return reply('🚨 *YOUR DRAGON HAS FAINTED!*\\n\\n🐉 Choose a healthy replacement from your party.\\n⌬ Use '+prefix+'swap <party slot 1-6>.\\n⏸️ The wild battle is paused until you switch.');
 if(r.pvp&&r.finished){const winnerDb=await readDatabase(),winner=winnerDb.players?.[r.winner],tag=winner?.whatsappName||winner?.username||'PvP Champion',mention=r.winner;return sock.sendMessage(message.key.remoteJid,{text:'🏆 *PVP ENDED*
━━━━━━━━━━━━━━━━━━
👑 Victor: @'+mention.split('@')[0]+'
🎖️ '+tag+'
✨ Rider XP: +'+(r.reward?.xp||500)+'
🐉 Dragon level: '+(r.winnerDragonLevel||1)+(r.winnerDragonLevels?.length?' (+'+r.winnerDragonLevels.length+')':'')+'
📊 Dragon XP: '+(r.winnerDragonXp||0)+' / '+xpNeeded(r.winnerDragonLevel||1)+'
🪙 Reward: +'+(r.reward?.coins||1000)+' Berries
🏅 PvP Wins: '+(winner?.pvpWins||1)+'\
'+'
━━━━━━━━━━━━━━━━━━
'+(r.reason||'Victory confirmed!'),mentions:[mention]},{quoted:message});}if(r.pvp)return reply('⚔️ *DUEL TURN*
✨ Technique: '+clean(r.move)+'
🎯 Accuracy: '+r.accuracy+'%
'+(r.miss?'💨 *ATTACK MISSED!*
💥 Damage dealt: 0':'💥 *DAMAGE DEALT: '+r.damage+'*')+'
🔋 PP remaining: '+(activeCheck?.moves?.[slot-1]?.pp??'—')+'
🩸 Opponent active dragon: '+clean(r.defenderDragon)+'  /  '+r.defenderHp+'/'+r.defenderMaxHp+' HP
'+(r.needsSwap?'🚨 *YOUR ACTIVE DRAGON HAS FAINTED!*
🐉 Choose a healthy replacement from your party.
⌬ Use '+prefix+'battle switch <slot> (1-6).
⏸️ Your opponent must wait until you switch.':'Next move: '+prefix+'battlefight 1-'+(maxSlot)));
 if(r.dungeon){if(r.cleared)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐎𝐍𝐂𝐋𝐔𝐒𝐈𝐎𝐍 ◈ ═══ ✧

🏆 *FLOOR 15 BOSS DEFEATED*

🌌 RIFT SEALED  /  ALL FLOORS CLEARED

✨ EXPERIENCE  /  +'+r.xp+' XP
🪙 DUNGEON COINS  /  +'+r.coins+'
🎁 REWARD  /  '+r.reward+' ×1  +  XP MANUAL ×1

━━━━━━━━━━ ✦ ━━━━━━━━━━

⌬ HUNTER SYSTEM  /  CLEAR CONFIRMED');if(r.won)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐕𝐈𝐂𝐓𝐎𝐑𝐘 ◈ ═══ ✧

🏰 FLOOR  /  '+String(r.floor).padStart(2,'0')+' OF 15

👾 *TARGET ELIMINATED*
_The creature dissolves into fading mana. The dungeon falls silent, but only for a moment._

━━━━━━━━━━ ✦ ━━━━━━━━━━

📦 𝐇𝐔𝐍𝐓𝐄𝐑 𝐑𝐄𝐖𝐀𝐑𝐃𝐒

✨ EXPERIENCE  /  +'+r.xp+' XP
🪙 DUNGEON COINS  /  +'+r.coins+'
🔓 NEXT FLOOR  /  '+String(r.floor+1).padStart(2,'0')+' OF 15

━━━━━━━━━━ ◈ ━━━━━━━━━━

📡 SYSTEM UPDATE  /  DEEPER MANA SIGNAL DETECTED

⚔️ DESCEND  /  '+prefix+'dungeon next
🌀 RUN STATUS  /  '+prefix+'dungeon status');if(r.lost)return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐅𝐀𝐋𝐋 ◈ ═══ ✧

💤 *HUNTER PARTY DEFEATED*

🌌 RIFT LINK  /  TERMINATED
🌀 RUN STATUS  /  FAILED

⌬ Return stronger. The gate remains.');return reply('✧ ═══ ◈ 𝐃𝐔𝐍𝐆𝐄𝐎𝐍 𝐂𝐎𝐌𝐁𝐀𝐓 ◈ ═══ ✧

🐉 TECHNIQUE  /  '+clean(r.move)+'
🎯 ACCURACY  /  '+r.accuracy+'%
🔋 PP LEFT  /  '+(activeCheck?.moves?.[slot-1]?.pp??'—')+'
'+(r.miss?'💨 *ATTACK MISSED!*
🐉 YOUR STRIKE  /  0 DAMAGE':'🐉 YOUR STRIKE  /  '+r.damage+' DAMAGE
👾 ENEMY VITALS  /  '+r.enemyHp+' HP

'+(r.specialTriggered?'👑 *BOSS SPECIAL TECHNIQUE ACTIVATED!*
⚡ '+clean(r.enemyMove)+'
':'')+'⚔️ HOSTILE TECHNIQUE  /  '+(r.enemyMove?clean(r.enemyMove):'COUNTERATTACK')+'
'+(r.counterMiss?'💨 ENEMY ATTACK  /  MISSED':'💢 INCOMING DAMAGE  /  '+r.counter)+'

❤️ YOUR DRAGON  /  '+r.dragonHp+' HP

━━━━━━━━━━ ✦ ━━━━━━━━━━

⌬ ACTION LINK  /  '+prefix+'battlefight 1-'+maxSlot));
 }
 const own=activeDragon(dbCheck.players?.[sender]);const first=r.enemyFirst?'⚡ Wild creature struck first!':'⚡ Your dragon seized the first strike!',hit=r.miss?'MISS':r.damage+' DAMAGE',effect=r.miss?'No hit registered.':r.effectiveness==='super effective'?'🔥 SUPER EFFECTIVE!':r.effectiveness==='not very effective'?'🛡️ RESISTED':'⚔️ Neutral impact',narration=r.miss?'💨 *'+clean(own?.species||'Your dragon')+'* lunges forward, but the technique cuts through empty air!':'🐉 *'+clean(own?.species||'Your dragon')+'* unleashes *'+clean(r.move)+'* with a thunderous impact!';
 if(r.won&&r.colossusLocation){const eye=r.eyeProgress?.awarded?.[0];const eyeText=eye?'
👁️ SEA EYE ACQUIRED  /  '+eye.name+'  •  '+eye.power:'
👁️ LINKED SEA EYE  /  ALREADY SECURED';const caption='✧ 𝐂𝐎𝐋𝐎𝐒𝐒𝐔𝐒 𝐃𝐄𝐅𝐄𝐀𝐓𝐄𝐃 ✧

🌌 *'+r.species+'*  /  ANOMALY COLLAPSED

✨ EXPERIENCE  /  +'+r.xp+' XP
🪙 BATTLE COINS  /  +'+r.coins+'
🎁 REWARD  /  '+(r.colossusReward?.item||'ancientscale')+' ×1  +  XP MANUAL ×2'+eyeText+'

━━━━━━━━━━ ✦ ━━━━━━━━━━

⌬ COLLECTION DATA  /  '+prefix+'eyes';if(eye)return sendSeaEyeImage(sock,message.key.remoteJid,eye,caption,message);return reply(caption);}
 if(r.won)return reply('✧ ═══ ◈ 𝐕𝐈𝐂𝐓𝐎𝐑𝐘 ◈ ═══ ✧

🐉 *'+clean(r.species)+'*  /  DEFEATED

⚔️ TECHNIQUE  /  '+clean(r.move)+'
💥 DAMAGE DEALT  /  '+hit+'
'+effect+'

✨ REWARD  /  +'+r.xp+' XP
🪙 BATTLE COINS  /  +'+r.coins+'
'+(r.levelUps?'📈 DRAGON LEVEL  /  '+(r.dragonLevel-r.levelUps)+' → '+r.dragonLevel+'  (+'+r.levelUps+')
💪 STATS INCREASED  /  HP • ATK • DEF • SPD
':'🐉 DRAGON LEVEL  /  '+r.dragonLevel+'
✨ LEVEL PROGRESS  /  '+r.dragonXp+' / '+xpNeeded(r.dragonLevel)+' XP  •  '+r.dragonXpToNext+' XP TO NEXT LEVEL
')+(r.milestones.length?'
📈 TECHNIQUE UNLOCK  /  LV '+r.milestones.join(', ')+'
':'')+'
🎯 CAPTURE  /  '+prefix+'capture masternet
_Use a capture item to recruit this creature._');
 if(r.enemy?.lost)return reply('╔════ 💀 DEFEAT ════╗
Your party has no active dragon left.
╚═══════════════════╝
✨ You still gained '+r.enemy.xp+' XP.
Use '+prefix+'rest to recover.');
 const enemy=r.enemy||{};
 return reply('✧ ═══ ◈ 𝐂𝐎𝐌𝐁𝐀𝐓 𝐇𝐔𝐃 ◈ ═══ ✧

'+first+'

⚔️ 𝐘𝐎𝐔𝐑 𝐓𝐄𝐂𝐇𝐍𝐈𝐐𝐔𝐄

✦ '+clean(r.move)+'
🎯 ACCURACY  /  '+r.accuracy+'%
🔋 PP LEFT  /  '+(own?.moves?.[slot-1]?.pp??'—')+'
💥 DAMAGE DEALT  /  '+hit+'
'+effect+'

━━━━━━━━━━ ✦ ━━━━━━━━━━

👾 𝐇𝐎𝐒𝐓𝐈𝐋𝐄 𝐂𝐎𝐔𝐍𝐓𝐄𝐑

✦ '+clean(enemy.move||'Unknown technique')+'
'+(enemy.miss?'💨 Enemy attack missed':'💢 Incoming  /  '+enemy.damage+' damage')+'

❤️ ENEMY VITALS  /  '+r.enemyHp+' HP
'+hpBar(r.enemyHp,r.enemy?.maxHp||r.enemyHp)+'

🐉 YOUR DRAGON  /  '+(own?.hp??'—')+'/'+(own?.maxHp??'—')+' HP

━━━━━━━━━━ ◈ ━━━━━━━━━━

⌬ '+prefix+'battle fight  /  '+prefix+'battle item
⌬ '+prefix+'swap 2  /  '+prefix+'flee');
}
};