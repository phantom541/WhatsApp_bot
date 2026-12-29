import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {updateDatabase} from '../lib/database.js';
import {activeDragon,ensureCollection} from '../lib/collection.js';
import {enemyTurn} from '../lib/combat.js';
export default {name:'swap',requiresStarter:true,description:'Swap party positions or switch active battle dragon',async execute({sender,reply,args,prefix,message}){
 const first=Number(args[0]),second=Number(args[1]);
 if(args.length>=2){
  if(!Number.isInteger(first)||!Number.isInteger(second)||first<1||first>6||second<1||second>6)return reply('Usage: '+prefix+'swap <position 1-6> <position 1-6>. Example: '+prefix+'swap 1 2');
  if(first===second)return reply('Choose two different party positions.');
  const r=await updateDatabase(db=>{
   const p=db.players[sender];if(!p)return {error:'Register first.'};
   ensureCollection(p);
   if(first>p.party.length||second>p.party.length)return {error:'Your party has '+p.party.length+' member(s). Choose two occupied positions from 1 to '+p.party.length+'.'};
   const a=first-1,b=second-1;
   [p.party[a],p.party[b]]=[p.party[b],p.party[a]];
   return {first,second,aId:p.party[a]||null,bId:p.party[b]||null};
  });
  if(r.error)return reply(r.error);
  return reply('🔄 Party positions '+first+' and '+second+' have been swapped. Use '+prefix+'party to view your new lineup.');
 }
 if(!Number.isInteger(first)||first<1||first>6)return reply('Use '+prefix+'swap <position 1-6> <position 1-6> to rearrange your party. During battle, '+prefix+'swap <position> switches your active dragon.');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],group=groupId(message.key.remoteJid),currentBattle=group&&world(db).battles[group];if(!p)return {error:'Register first.'};if(currentBattle&&(currentBattle.kind==='pvp'?![currentBattle.player,currentBattle.opponent].includes(sender):currentBattle.player!==sender))return {error:'Another player is battling.'};
  const pvpBattle=group&&world(db).battles[group]?.kind==='pvp'?world(db).battles[group]:null;
  if(pvpBattle){
   ensureCollection(p);
   if(pvpBattle.pendingSwitch!==sender)return {error:'You can only switch after your active dragon faints.'};
   const id=p.party?.[first-1],d=p.dragons.find(x=>x.id===id);
   if(!d||d.hp<=0)return {error:'That party slot has no healthy dragon. Choose another slot.'};
   p.activeDragonId=id;
   delete pvpBattle.pendingSwitch;
   pvpBattle.turn=sender===pvpBattle.player?pvpBattle.opponent:pvpBattle.player;
   pvpBattle.lastActionAt=Date.now();
   return {pvp:true,species:d.species,next:pvpBattle.turn};
  }
  if(!p.activeEncounter){p.activeDragonId=id;return {selected:true,species:d.species};}
  const id=p.party?.[first-1],d=p.dragons.find(x=>x.id===id);
  if(!d||d.hp<=0)return {error:'That party slot has no healthy dragon.'};
  const current=activeDragon(p);
  if(!p.pendingBattleSwitch&&current?.id===id)return {error:'That dragon is already active.'};
  p.activeDragonId=id;
  if(p.pendingBattleSwitch){delete p.pendingBattleSwitch;if(group)touchBattle(db,group,sender);return {species:d.species,resumed:true};}
  if(group)touchBattle(db,group,sender);
  const enemy=enemyTurn(p,p.activeEncounter);if(enemy.lost&&group)endBattle(db,group);if(enemy.exhausted||enemy.needsSwitch)p.pendingBattleSwitch={encounterId:p.activeEncounter?.id,createdAt:Date.now()};return {species:d.species,enemy};
 });
 if(r.error)return reply(r.error);
 if(r.selected)return reply('🎯 *ACTIVE DRAGON SELECTED*\\n🐉 Field leader / first battle dragon: *'+r.species+'*\\nYour choice is saved.');\n if(r.pvp)return reply('🔄 *BATTLE SWITCH COMPLETE*\n🐉 Active dragon: *'+r.species+'*\n⚔️ Your opponent may now take their turn.');
 return reply(r.resumed?'🔄 *BATTLE RESUMED*\n🐉 Active dragon: *'+r.species+'*\n⌬ Your turn. Use '+prefix+'battle fight to choose a move.':'🔄 Swapped to '+r.species+'. Your turn ended. '+(r.enemy.lost?'Your team lost. +'+r.enemy.xp+' XP.':r.enemy.exhausted?'🚨 Your dragon fainted. Choose a replacement with '+prefix+'swap <slot>.':'Enemy dealt '+r.enemy.damage+' damage.'));
}};