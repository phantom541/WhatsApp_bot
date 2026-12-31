import {readDatabase,updateDatabase} from '../lib/database.js';
import {groupId,world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {ensureMoves,moveSlotLimit} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import capture from './capture.js';
import swapCommand from './swap.js';
import {card,moveCard,safe} from '../lib/theme.js';
import {BATTLE_EMOTES,emoteText} from '../lib/battle-announcement.js';

export default {
 name:'battle',
 requiresStarter:true,
 description:'Show battle moves and actions',
 async execute({sender,reply,args,prefix,message}){
  const db=await readDatabase(),p=db.players[sender],group=groupId(message?.key?.remoteJid),battle=group&&world(db).battles[group];
  const pvp=battle?.kind==='pvp'&&[battle.player,battle.opponent].includes(sender);
  if(!p)return reply('Register first with '+prefix+'register.');
  if(!pvp&&!p.activeEncounter&&!p.dungeonBattle)return reply(card('NO BATTLE',[
   '🐉 There is no battle right now.',
   '🌲 Find a dragon: '+prefix+'hunt',
   '🏰 Or enter a dungeon: '+prefix+'dungeon next'
  ]));
  const action=(args[0]||'').toLowerCase();
  if(action==='capture'){
   const sub=(args[1]||'').toLowerCase();
   if(['release','free','letgo','skip'].includes(sub))return capture.execute({sender,reply,args:[sub],prefix});
   if(sub!=='use'||!args[2])return reply('🪤 *CAPTURE COMMAND*\nCatch: '+prefix+'battle capture use <item name>\nExample: '+prefix+'battle capture use masternet\nRelease: '+prefix+'battle capture release');
   return capture.execute({sender,reply,args:[args.slice(2).join(' ')],prefix});
  }
  if(action==='switch'||action==='swap'||action==='swi'){
   if(!args[1])return reply('🐉 Use '+prefix+'swap <party slot 1-6> to switch to a healthy dragon.');
   return swapCommand.execute({sender,reply,args:[args[1]],prefix,message});
  }
  if(action==='item'){
   if(pvp)return reply('🎒 Items are not allowed in PvP.');
   return reply('🎒 Open '+prefix+'bag, then '+prefix+'use potion or '+prefix+'use guardtonic. Using an item ends your turn.');
  }
  if(action==='emote'||action==='emotes'){
   const key=(args[1]||'').toLowerCase();
   if(!key)return reply(card('BATTLE EMOTES',[
    '📣 Set a short line before your next attack:',
    '• '+prefix+'battle emote roar',
    '• '+prefix+'battle emote taunt',
    '• '+prefix+'battle emote cheer',
    '• '+prefix+'battle emote growl',
    'Or add one to an attack: '+prefix+'battlefight 1 roar'
   ]));
   if(!Object.hasOwn(BATTLE_EMOTES,key))return reply('Unknown emote. Choose roar, taunt, cheer or growl.');
   await updateDatabase(db=>{const pl=db.players[sender];if(pl)pl.battleEmote=key;});
   return reply('📣 Battle emote set: '+emoteText(key,activeDragon(p)?.species||'Your dragon')+'\nIt will show before your next attack.');
  }
  if(action==='fight'||action==='moves'){
   const d=activeDragon(p);
   if(!d)return reply('🐉 No healthy party dragon. Heal with '+prefix+'rest or '+prefix+'heal.');
   ensureMoves(d);
   const colossusMovesList=colossusMoves(d);
   const colossal=Boolean(colossusMovesList);
   const moves=colossal?colossusMovesList:(d.moves||[]);
   const limit=moveSlotLimit(d);
   const head=(colossal?'👑 ':'🐉 ')+'*Moves | '+safe(d.species)+' ATTACK*\n❤️ HP: '+(d.hp??'?')+'/'+(d.maxHp??'?')+'  •  ⚡ Moves: '+moves.length+'/'+limit;
   return reply([head,'',...moves.map((m,i)=>moveCard(m,i+1,prefix))].join('\n'));
  }
  return reply(card('BATTLE COMMANDS',[
   '⚔️ '+prefix+'battle fight — see your moves',
   '💥 '+prefix+'battlefight <1-6> — use a move',
   '✦ '+prefix+'battlefight bond — Soulbound Bond Skill (wild battles)',
   pvp?'🔄 '+prefix+'swap <slot> — switch after a faint':'🔄 '+prefix+'swap <slot> — switch dragon',
   pvp?'':'🎒 '+prefix+'battle item — item help',
   '📣 '+prefix+'battle emote <roar|taunt|cheer|growl> — battle line',
   '🏃 '+prefix+'flee — leave the battle'
  ]));
 }
};
