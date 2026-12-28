import {readDatabase} from '../lib/database.js';
import {groupId,world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {ensureMoves} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import capture from './capture.js';
import swapCommand from './swap.js';
const safe=s=>String(s||'Unknown').replace(/[\u0000-\u001F*_~`]/g,'');
const description=m=>m.description||('A '+String(m.type||'mystic')+' technique that channels its element into a focused attack.');
const moveLine=(m,i,prefix)=>'╭─ [ '+(i+1)+' ] '+safe(m.name)+'\n│ TYPE  '+safe(m.type||'Unknown')+'\n│ POWER '+(m.power??'—')+'   /   ACC '+(m.accuracy??100)+'%\n╰─ SELECT  '+prefix+'battlefight '+(i+1);
export default {name:'battle',requiresStarter:true,description:'Show battle actions or moves/items',async execute({sender,reply,args,prefix,message}){
 const db=await readDatabase(),p=db.players[sender],group=groupId(message?.key?.remoteJid),battle=group&&world(db).battles[group],pvp=battle?.kind==='pvp'&&[battle.player,battle.opponent].includes(sender);
 if(!p)return reply('Register first with '+prefix+'register.');
 if(!pvp&&!p.activeEncounter&&!p.dungeonBattle)return reply('⛔ No active battle. Battle commands can only be used during an encounter. Use '+prefix+'hunt or '+prefix+'dungeon next to begin.');
 const action=(args[0]||'').toLowerCase();
 if(action==='capture'){
  if((args[1]||'').toLowerCase()!=='use'||!args[2])return reply('🪤 *CAPTURE COMMAND*\nUse: '+prefix+'battle capture use <item name>\nExample: '+prefix+'battle capture use masternet');
  return capture.execute({sender,reply,args:[args.slice(2).join(' ')],prefix});
 }
 if(pvp&&(action==='switch'||action==='swi')){
  if(!args[1])return reply('Use '+prefix+'battle switch <party slot 1-6> to choose a healthy replacement dragon.');
  return swapCommand.execute({sender,reply,args:[args[1]],prefix,message});
 }
 if(pvp&&action==='item')return reply('Items are not available during PvP.');
 if(action==='item')return reply('🎒 Use '+prefix+'bag to see supplies, then '+prefix+'use potion or '+prefix+'use guardtonic. Using an item ends your turn.');
 if(action==='fight'){
  const d=activeDragon(p);
  if(!d)return reply('No healthy party dragon. Use '+prefix+'flee then '+prefix+'rest.');
  const colossus=colossusMoves(d);
  const moves=colossus|| (ensureMoves(d),d.moves);
  return reply('╔═══ ⚔️ TACTICAL CONSOLE ═══╗\nUNIT  /  '+safe(d.species)+'\nLOADOUT  /  '+moves.length+' EQUIPPED TECHNIQUES\n╚═══════════════════════════╝\n'+moves.map((m,i)=>moveLine(m,i,prefix)).join('\n')+'\n\nINPUT  /  '+prefix+'battlefight <1-'+moves.length+'>\nChoose one technique to commit your turn.');
 }
 return reply('⚔️ *BATTLE COMMANDS*\n'+prefix+'battle fight - view available moves\n'+prefix+'battle item - view usable items\n'+prefix+'flee - leave the battle\n'+(pvp?prefix+'battle switch 2 - replace a fainted dragon in PvP\n':'')+prefix+'swap 2 - switch/rearrange party dragon');
}};