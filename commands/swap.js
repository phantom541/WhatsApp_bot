import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {updateDatabase} from '../lib/database.js';
import {activeDragon,ensureCollection,partyDragon,promotePartyMemberToLead,resumeDungeonWithPartyMember,setBattleLead} from '../lib/collection.js';
import {enemyTurn} from '../lib/combat.js';
export default {name:'swap',requiresStarter:true,description:'Switch active party member or rearrange formation',async execute({sender,reply,args,prefix,message}){
 const first=Number(args[0]),second=Number(args[1]);
 if(args.length>=2){
  if(!Number.isInteger(first)||!Number.isInteger(second)||first<1||first>6||second<1||second>6)return reply('Usage: '+prefix+'swap <position 1-6> <position 1-6>. Example: '+prefix+'swap 1 2');
  if(first===second)return reply('Choose two different party positions.');
  const r=await updateDatabase(db=>{
   const p=db.players[sender];if(!p)return {error:'Register first.'};
   const group=groupId(message?.key?.remoteJid),currentBattle=group&&world(db).battles[group];
   ensureCollection(p);
   if(p.activeEncounter||p.dungeonBattle||(currentBattle&&[currentBattle.player,currentBattle.opponent].includes(sender)))return {error:'Party formation cannot be rearranged during an active battle. Use '+prefix+'swap <slot> to switch fighters; rearrange after the battle.'};
   if(first>p.party.length||second>p.party.length)return {error:'Your party has '+p.party.length+' member(s). Choose two occupied positions from 1 to '+p.party.length+'.'};
   [p.party[first-1],p.party[second-1]]=[p.party[second-1],p.party[first-1]];
   setBattleLead(p);
   return {first,second};
  });
  if(r.error)return reply(r.error);
  return reply('🔄 Party positions '+first+' and '+second+' have been swapped. Position 1 will lead your next battle. Use '+prefix+'party to view your formation.');
 }
 if(!Number.isInteger(first)||first<1||first>6)return reply('Use '+prefix+'swap <slot 1-6> during battle to switch fighters, or inside a dungeon lobby to move that healthy member into position 1. Use '+prefix+'swap <slot 1-6> <slot 1-6> to rearrange your formation.');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],group=groupId(message.key.remoteJid),currentBattle=group&&world(db).battles[group];
  if(!p)return {error:'Register first.'};
  if(currentBattle&&(currentBattle.kind==='pvp'?![currentBattle.player,currentBattle.opponent].includes(sender):currentBattle.player!==sender))return {error:'Another player is battling.'};
  ensureCollection(p);
  const pvpBattle=group&&world(db).battles[group]?.kind==='pvp'?world(db).battles[group]:null;
  const d=partyDragon(p,first),id=d?.id;
  if(!d||!(Number(d.hp)>0))return {error:'That party slot has no healthy dragon or Colossus. Choose another slot.'};
  if(pvpBattle){
   if(pvpBattle.pendingSwitch!==sender)return {error:'You can only switch after your active party member faints.'};
   p.activeDragonId=id;
   delete pvpBattle.pendingSwitch;
   pvpBattle.turn=sender;
   pvpBattle.lastActionAt=Date.now();
   return {pvp:true,species:d.species,next:pvpBattle.turn};
  }
  if(p.dungeonBattle){
   const resumed=Boolean(p.pendingBattleSwitch);
   const selection=resumeDungeonWithPartyMember(p,first);
   if(selection.error)return {error:selection.error};
   if(group)touchBattle(db,group,sender);
   return {dungeon:true,resumed,species:selection.dragon.species};
  }
  if(p.activeDungeon&&!p.activeEncounter){
   const lead=promotePartyMemberToLead(p,first);
   if(!lead)return {error:'That party slot cannot become the dungeon lead. Choose a healthy dragon or Colossus.'};
   return {dungeonLead:true,species:lead.species,slot:first};
  }
  if(!p.activeEncounter){p.activeDragonId=id;return {selected:true,species:d.species};}
  const current=activeDragon(p);
  if(!p.pendingBattleSwitch&&current?.id===id)return {error:'That party member is already active.'};
  p.activeDragonId=id;
  if(p.pendingBattleSwitch){
   delete p.pendingBattleSwitch;
   if(group)touchBattle(db,group,sender);
   return {species:d.species,resumed:true};
  }
  if(group)touchBattle(db,group,sender);
  const enemy=enemyTurn(p,p.activeEncounter);
  if(enemy.lost&&group)endBattle(db,group);
  if(enemy.needsSwitch)p.pendingBattleSwitch={encounterId:p.activeEncounter?.id,createdAt:Date.now()};
  return {species:d.species,enemy};
 });
 if(r.error)return reply(r.error);
 if(r.dungeonLead)return reply('🏰 *DUNGEON FIELD LEAD UPDATED*\n🐉 Lead: *'+r.species+'*\n✅ Moved into party position 1.\n⚔️ Use '+prefix+'dungeon next to start the floor.');
 if(r.selected)return reply('🎯 *ACTIVE PARTY MEMBER SELECTED*\n🐉 Active fighter: *'+r.species+'*\nParty position 1 remains the automatic lead for your next battle.');
 if(r.pvp)return reply('🔄 *BATTLE SWITCH COMPLETE*\n🐉 Active party member: *'+r.species+'*\n⚔️ Your turn is ready. Use '+prefix+'battlefight 1-6.');
 if(r.dungeon)return reply((r.resumed?'🔄 *DUNGEON BATTLE RESUMED*':'🔄 *DUNGEON PARTY SWITCHED*')+'\n🐉 Active party member: *'+r.species+'*\n⚔️ Use '+prefix+'battlefight 1-6 to continue.');
 if(r.resumed)return reply('🔄 *BATTLE RESUMED*\n🐉 Active party member: *'+r.species+'*\n⌬ Your turn. Use '+prefix+'battle fight to choose a move.');
 return reply('🔄 Switched to '+r.species+'. Your turn ended. '+(r.enemy.lost?'Your team lost. +'+r.enemy.xp+' XP.':r.enemy.needsSwitch?'🚨 Your active party member fainted. Choose a replacement with '+prefix+'swap <slot>.':'Enemy dealt '+r.enemy.damage+' damage. Your active member now has '+r.enemy.dragonHp+'/'+r.enemy.dragonMaxHp+' HP.'));
}};
