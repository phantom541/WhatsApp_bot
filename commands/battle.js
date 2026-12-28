import {readDatabase} from '../lib/database.js';
import {groupId,world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {ensureMoves} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
const safe=s=>String(s||'Unknown').replace(/[\u0000-\u001F*_~`]/g,'');
const description=m=>m.description||('A '+String(m.type||'mystic')+' technique that channels its element into a focused attack.');
const moveCard=(m,i,prefix)=>'*#'+(i+1)+'*\n❓ *Move:* '+safe(m.name)+'\n〽 *PP:* '+(m.pp??m.ppMax??15)+' / '+(m.ppMax??15)+'\n🎗 *Type:* '+safe(m.type)+'\n🎃 *Power:* '+m.power+'\n🎐 *Accuracy:* '+m.accuracy+'%\n🧧 *Description:* '+description(m)+'\nUse *'+prefix+'battlefight '+(i+1)+'* to use this move.';
export default {name:'battle',requiresStarter:true,description:'Show battle actions or moves/items',async execute({sender,reply,args,prefix,message}){
 const db=await readDatabase(),p=db.players[sender],group=groupId(message?.key?.remoteJid),battle=group&&world(db).battles[group],pvp=battle?.kind==='pvp'&&[battle.player,battle.opponent].includes(sender);
 if(!p)return reply('Register first with '+prefix+'register.');
 if(!pvp&&!p.activeEncounter&&!p.dungeonBattle)return reply('⛔ No active battle. Battle commands can only be used during an encounter. Use '+prefix+'hunt or '+prefix+'dungeon next to begin.');
 const action=(args[0]||'').toLowerCase();
 if(pvp&&action==='item')return reply('Items are not available during PvP.');
 if(action==='item')return reply('🎒 Use '+prefix+'bag to see supplies, then '+prefix+'use potion or '+prefix+'use guardtonic. Using an item ends your turn.');
 if(action==='fight'){
  const d=activeDragon(p);
  if(!d)return reply('No healthy party dragon. Use '+prefix+'flee then '+prefix+'rest.');
  const colossus=colossusMoves(d);
  const moves=colossus|| (ensureMoves(d),d.moves);
  return reply('⚔️ *MOVES | '+safe(d.species)+'*\n━━━━━━━━━━━━━━━━━━\n'+moves.map((m,i)=>moveCard(m,i,prefix)).join('\n\n')+'\n━━━━━━━━━━━━━━━━━━\nUse '+prefix+'battlefight <number> to select a move.');
 }
 return reply('⚔️ *BATTLE COMMANDS*\n'+prefix+'battle fight - view available moves\n'+prefix+'battle item - view usable items\n'+prefix+'flee - leave the battle\n'+prefix+'swap 2 - switch party member (uses your turn)');
}};