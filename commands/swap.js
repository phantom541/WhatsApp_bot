import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {updateDatabase} from '../lib/database.js';
import {activeDragon,ensureCollection,partyDragon,promotePartyMemberToLead,resumeDungeonWithPartyMember,setBattleLead} from '../lib/collection.js';
import {enemyTurn} from '../lib/combat.js';
import {isColossusEntity} from '../lib/colossus-moves.js';
import {card} from '../lib/theme.js';

export default {
 name:'swap',
 aliases:['switch'],
 requiresStarter:true,
 description:'Switch your active dragon, or rearrange party positions with two numbers',
 async execute({sender,reply,args,prefix,message}){
  const first=Number(args[0]),second=Number(args[1]);
  if(args.length>=2){
   if(!Number.isInteger(first)||!Number.isInteger(second)||first<1||first>6||second<1||second>6)return reply('🐉 Usage: '+prefix+'swap <position 1-6> <position 1-6>. Example: '+prefix+'swap 1 2');
   if(first===second)return reply('Choose two different party positions.');
   const r=await updateDatabase(db=>{
    const p=db.players[sender];if(!p)return {error:'Register first.'};
    const group=groupId(message?.key?.remoteJid),currentBattle=group&&world(db).battles[group];
    ensureCollection(p);
    const inPvp=currentBattle?.kind==='pvp'&&[currentBattle.player,currentBattle.opponent].includes(sender);
    const inBattle=Boolean(p.dungeonBattle||p.pendingBattleSwitch||inPvp||(currentBattle&&currentBattle.player===sender)||(currentBattle?.kind==='raid'&&currentBattle.participants?.[sender]));
    if(inBattle)return {error:'You cannot rearrange the party during a battle. Use '+prefix+'swap <slot> to switch fighters.'};
    if(first>p.party.length||second>p.party.length)return {error:'Your party has '+p.party.length+' member(s). Choose two occupied positions from 1 to '+p.party.length+'.'};
    [p.party[first-1],p.party[second-1]]=[p.party[second-1],p.party[first-1]];
    setBattleLead(p);
    return {first,second};
   });
   if(r.error)return reply(r.error);
   return reply('🔄 Party positions '+first+' and '+second+' swapped.\n🐉 View formation: '+prefix+'party');
  }
  if(!Number.isInteger(first)||first<1||first>6)return reply('🐉 Usage: '+prefix+'swap <slot 1-6> to switch your active dragon during battle, or '+prefix+'swap <slotA> <slotB> to reorder the party.');
  const r=await updateDatabase(db=>{
   const p=db.players[sender],group=groupId(message?.key?.remoteJid),currentBattle=group&&world(db).battles[group];
   if(!p)return {error:'Register first.'};
   const isDungeonPartyMember=currentBattle?.kind==='dungeon-party'&&currentBattle.members?.includes(sender),isRaidParticipant=currentBattle?.kind==='raid'&&Boolean(currentBattle.participants?.[sender]);if(currentBattle&&!isDungeonPartyMember&&!isRaidParticipant&&(currentBattle.kind==='pvp'?![currentBattle.player,currentBattle.opponent].includes(sender):currentBattle.player!==sender))return {error:'Another player is battling.'};
   ensureCollection(p);
   const pvpBattle=currentBattle?.kind==='pvp'&&[currentBattle.player,currentBattle.opponent].includes(sender)?currentBattle:null;
   const d=partyDragon(p,first),id=d?.id;
   if(!d||!(Number(d.hp)>0))return {error:'That party slot has no healthy dragon or Colossus. Choose another slot.'};
   if(isRaidParticipant){
    if(!currentBattle.participants[sender]?.fainted)return {error:'You can switch during a raid only after your active dragon faints.'};
    p.activeDragonId=id;currentBattle.participants[sender].fainted=false;
    return {raid:true,species:d.species};
   }
   if(pvpBattle){
    if(pvpBattle.pendingSwitch!==sender)return {error:'You can only switch after your active dragon faints in PvP.'};
    p.activeDragonId=id;
    delete pvpBattle.pendingSwitch;
    pvpBattle.turn=sender;
    pvpBattle.lastActionAt=Date.now();
    if(!activeDragon(p)||String(activeDragon(p).id)!==String(id))return {error:'That dragon could not become the active fighter. Choose another healthy slot.'};
    return {pvp:true,species:d.species,maxSlots:isColossusEntity(d)?6:4};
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
   const inWildBattle=Boolean(p.activeEncounter&&(p.activeBattle||currentBattle));
   if(!inWildBattle){
    // No battle is running: make the chosen dragon active and put it in party slot 1.
    const lead=promotePartyMemberToLead(p,first);
    if(!lead)return {error:'That party slot cannot become the active dragon.'};
    p.activeDragonId=lead.id;
    return {selected:true,species:lead.species,slot:1};
   }
   const current=activeDragon(p);
   if(!p.pendingBattleSwitch&&current?.id===id)return {error:'That dragon is already your active fighter.'};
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
  if(r.error)return reply('🐉 *DRAGON SWITCH*\n'+r.error);
  if(r.dungeonLead)return reply(card('DUNGEON LEAD CHANGED',['🐉 Lead: *'+r.species+'*','✅ Moved to party slot 1.','⚔️ Start the floor: '+prefix+'dungeon next']));
  if(r.selected)return reply(card('ACTIVE DRAGON SET',['🐉 *'+r.species+'* is now your active dragon.','📦 Moved to party slot 1.','⚔️ It will enter your next battle.']));
  if(r.raid)return reply(card('RAID SWITCH COMPLETE',['🐉 Active fighter: *'+r.species+'*','⚔️ Your next raid turn is ready.','💥 Attack with '+prefix+'raid attack <1-4|bond>']),[sender]);
  if(r.pvp)return reply(card('PVP SWITCH COMPLETE',['🐉 Active fighter: *'+r.species+'*','⚔️ Your turn is ready!','💥 Attack now: '+prefix+'battlefight 1-'+(r.maxSlots||4)]));
  if(r.dungeon)return reply(card(r.resumed?'DUNGEON BATTLE RESUMED':'DUNGEON PARTY SWITCHED',['🐉 Active fighter: *'+r.species+'*','⚔️ Continue: '+prefix+'battlefight 1-4']));
  if(r.resumed)return reply(card('BATTLE RESUMED',['🐉 Active dragon: *'+r.species+'*','⚔️ Your turn: '+prefix+'battlefight 1-4']));
  return reply(card('DRAGON SWITCHED',['🐉 You sent out *'+r.species+'*.',
   r.enemy.lost?'💀 Your party has fallen. +'+r.enemy.xp+' XP.':r.enemy.needsSwitch?'🚨 *'+r.species+'* fainted! Pick a new dragon with '+prefix+'swap <slot>.':'💥 Enemy dealt '+r.enemy.damage+' damage.',
   '❤️ *'+r.species+'* HP: '+r.enemy.dragonHp+'/'+r.enemy.dragonMaxHp,
   '⚔️ Your turn ended. Enemy attacked once.']));
 }
};
