import {updateDatabase} from '../lib/database.js';
import {useMove} from '../lib/combat.js';
import {dungeonFight} from '../lib/dungeon-combat.js';
import {pvpMove} from '../lib/pvp.js';
import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {sendSeaEyeImage} from '../lib/sea-eye-images.js';
export default {name:'battlefight',requiresStarter:true,description:'Use a move by slot number',async execute({sender,reply,args,prefix,message,sock}){
 const dbCheck=await (await import('../lib/database.js')).readDatabase();const playerCheck=dbCheck.players?.[sender];const groupCheck=groupId(message?.key?.remoteJid),battleCheck=groupCheck&&world(dbCheck).battles[groupCheck];const inPvp=battleCheck?.kind==='pvp'&&[battleCheck.player,battleCheck.opponent].includes(sender);if(!playerCheck||(!inPvp&&!playerCheck.activeEncounter&&!playerCheck.dungeonBattle))return reply('⛔ No active battle. Battle commands can only be used during an encounter.');
 const slot=Number(args[0]);if(!Number.isInteger(slot)||slot<1||slot>12)return reply('Use '+prefix+'battlefight followed by a move number (1-4 for dragons, 1-12 for Colossi).');
 const group=groupId(message.key.remoteJid);
 const r=await updateDatabase(db=>{const p=db.players[sender];if(group&&world(db).battles[group]?.kind==='pvp')return {...pvpMove(db,group,sender,slot),pvp:true};if(group&&world(db).battles[group]?.player!==sender&&world(db).battles[group])return {error:'Another player is battling in this group.'};if(group&&world(db).spawns[group]&&!world(db).battles[group])return {error:'Use _catch to begin battling the spawned dragon.'};if(group&&world(db).battles[group])touchBattle(db,group,sender);if(p.dungeonBattle){const result=dungeonFight(p,slot);if((result.won||result.lost)&&group)endBattle(db,group);return {...result,dungeon:true}}if(group&&world(db).battles[group]?.kind==='wild'&&!p.activeEncounter)return {error:'Begin the encounter with _catch.'};const result=useMove(p,slot);if(group&&world(db).spawns[group]&&p.activeEncounter)world(db).spawns[group].hp=p.activeEncounter.hp;if(group&&(result.won||result.enemy?.lost))endBattle(db,group);return result});
 if(r.error)return reply(r.error);
 if(r.pvp)return reply(r.finished?'🏆 PvP finished! Winner: '+r.winner+'. '+(r.reason||''):'⚔️ PvP '+r.move+': '+(r.miss?'missed':r.damage+' damage')+'. Enemy HP: '+r.defenderHp+'. '+(r.needsSwap?'Opponent must switch to a healthy dragon. ':'')+'Next player, use '+prefix+'battlefight 1-4.');
 if(r.dungeon){if(r.cleared)return reply('🏆 *DUNGEON CLEARED!* Floor 10 boss defeated. +'+r.xp+' XP, +'+r.coins+' coins, '+r.reward+' ×1 and XP Manual ×1!');if(r.won)return reply('⚔️ Monster defeated! +'+r.xp+' XP, +'+r.coins+' coins. Floor '+r.floor+'/10 unlocked. Use '+prefix+'dungeon next.');if(r.lost)return reply('💤 Your party was defeated. The dungeon run ended.');return reply('⚔️ You dealt '+r.damage+' damage. Enemy HP: '+r.enemyHp+'.\n'+(r.enemyMove?(r.boss?'👑 Boss':'👾 Monster')+' used *'+r.enemyMove+'*: '+(r.counterMiss?'missed':r.counter+' damage')+'.':'Counterattack: '+r.counter+'.')+' Your dragon HP: '+r.dragonHp+'.')}
 const first=r.enemyFirst?'Wild dragon attacked first. ':'Your dragon attacked first. ',hit=r.miss?'missed':r.damage+' damage ('+r.effectiveness+')';
 if(r.won&&r.colossusLocation){
   const eye=r.eyeProgress?.awarded?.[0];
   const eyeText=eye?'\n👁️ Eye earned: '+eye.name+' ('+eye.power+').':'\n👁️ You already claimed this Colossus’s linked Eye.';
   const caption='🌌 *COLOSSUS DEFEATED!* '+r.species+' joins your '+r.colossusLocation+'!\n✨ +'+r.xp+' XP\n🪙 +'+r.coins+' battle coins and +'+(r.colossusReward?.coins||0)+' bonus coins\n🎁 Loot: '+(r.colossusReward?.item||'ancientscale')+' ×1 and XP Manual ×2.'+eyeText+'\nUse '+prefix+'eyes to view your collection.';
   if(eye)return sendSeaEyeImage(sock,message.key.remoteJid,eye,caption,message);
   return reply(caption);
 }
 if(r.won)return reply('🏆 '+first+r.move+' dealt '+hit+'. Defeated '+r.species+'! +'+r.xp+' XP and +'+r.coins+' coins.\n'+(r.milestones.length?'Move swap unlocked at level '+r.milestones.join(', ')+'!\n':'')+'Recruit it: '+prefix+'recruit party or '+prefix+'recruit den.');
 if(r.enemy?.lost)return reply('💤 Defeat. You still earned '+r.enemy.xp+' XP. Use '+prefix+'rest to recover.');
 return reply('⚔️ '+first+r.move+' dealt '+hit+'. Enemy HP: '+r.enemyHp+'.\nWild '+r.enemy.move+' dealt '+r.enemy.damage+' damage.\n'+prefix+'battle fight | '+prefix+'battle item | '+prefix+'swap 2 | '+prefix+'flee');
}};
