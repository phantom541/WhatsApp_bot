import {readDatabase} from '../lib/database.js';
import {groupId,world} from '../lib/world-events.js';
import {activeDragon} from '../lib/collection.js';
import {ensureMoves} from '../lib/moves.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import capture from './capture.js';
import swapCommand from './swap.js';
const safe=s=>String(s||'Unknown').replace(/[\u0000-\u001F*_~`]/g,'');
const description=m=>m.description||('A '+String(m.type||'mystic')+' technique that channels its element into a focused attack.');
const TYPE_ICON={shadow:'🌑',metal:'⚙️',tide:'🌊',storm:'⚡',stone:'🪨',ember:'🔥',bloom:'🌿',frost:'❄️',venom:'☠️',mystic:'✨'};
const ppLine=m=>{
 const rawPP=Number(m?.pp),rawMax=Number(m?.maxPP);
 const maxPP=Number.isFinite(rawMax)&&rawMax>0?Math.floor(rawMax):(Number.isFinite(rawPP)&&rawPP>0?Math.floor(rawPP):10);
 const pp=Number.isFinite(rawPP)?Math.max(0,Math.min(maxPP,Math.floor(rawPP))):maxPP;
 return pp+'/'+maxPP;
};
const moveLine=(m,i,prefix)=>`${i+1}. ${TYPE_ICON[String(m.type||'mystic').toLowerCase()]||'✨'} *${safe(m.name)}*  •  ${safe(m.type||'mystic')}\n   💥 ${m.power??'—'} PWR  🎯 ${m.accuracy??100}%  🔋 ${ppLine(m)} PP\n   ➜ ${prefix}battlefight ${i+1}`;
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
  ensureMoves(d);
  const moves=colossusMoves(d)||d.moves;
  return reply('⚔️ *'+safe(d.species)+' | MOVE MENU*\n❤️ HP '+(d.hp??'?')+'/'+(d.maxHp??'?')+'  •  🐉 '+moves.length+' moves\n━━━━━━━━━━━━━━━━━━\n'+moves.map((m,i)=>moveLine(m,i,prefix)).join('\n')+'\n━━━━━━━━━━━━━━━━━━\n⚡ *Choose your move!*\n🔋 PP is spent when a move is used.');
 }
 return reply('⚔️ *BATTLE COMMANDS*\n'+prefix+'battle fight - view available moves\n'+prefix+'battle item - view usable items\n'+prefix+'flee - leave the battle\n'+(pvp?prefix+'battle switch 2 - replace a fainted dragon in PvP\n':'')+prefix+'swap 2 - switch/rearrange party dragon');
}};