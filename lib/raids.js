// Dragon Raids: 1 to 5 riders share one boss HP pool in a WhatsApp group.
// The boss has phases and hits back after each attack. Rewards follow damage share.
import {randomInt} from 'node:crypto';
import {createBattleState,touchBattleState,finishBattleState} from './battle-state.js';
import {world} from './world-events.js';
import {activeDragon,effectiveDragonStats,ensureCollection,hasHealthyPartyMember,partyDragon} from './collection.js';
import {ensureMoves,spendMovePP} from './moves.js';
import {colossusMoves} from './colossus-moves.js';
import {damageEstimate,moveAccuracy} from './combat.js';
import {creditCurrency} from './economy.js';
import {giveItem,canGiveItem} from './items.js';
import {awardRiderXp} from './rider-progression.js';
import {recordQuest,recordMoveType} from './quests.js';
import {addBond,BOND_GAINS,bondSkillFor} from './bond.js';
import {recordReputation} from './reputation.js';
import {recordGuildEvent} from './guild-progression.js';

export const RAID_MAX_RIDERS=5;
export const RAID_LOBBY_MS=180000;
export const RAID_MATERIAL_CHANCE=40;
export const PHASE_MOVES=Object.freeze(['Crushing Blow','Worldquake','Final Cataclysm']);

export const RAID_BOSSES=Object.freeze({
 ashentitan:{id:'ashentitan',name:'The Ashen Titan',icon:'🔥',level:100,hp:90000,attack:450,defense:360,speed:180,type:'ember',phases:2,coins:80000,material:'volcanicore',description:'A walking mountain of ember and iron.'},
 hollowking:{id:'hollowking',name:'The Hollow King',icon:'👑',level:100,hp:110000,attack:495,defense:420,speed:255,type:'shadow',phases:2,coins:100000,material:'furycrystal',description:'A crowned wraith that rules an empty throne.'},
 stormdevourer:{id:'stormdevourer',name:'The Storm Devourer',icon:'⚡',level:100,hp:120000,attack:540,defense:390,speed:330,type:'storm',phases:3,coins:120000,material:'skyshard',description:'A beast that feeds on thunderheads.'},
 abyssalserpent:{id:'abyssalserpent',name:'The Abyssal Serpent',icon:'🌊',level:100,hp:140000,attack:570,defense:450,speed:285,type:'tide',phases:3,coins:140000,material:'oceanheart',description:'A coiled shadow beneath the black tide.'},
 worldeater:{id:'worldeater',name:'The World Eater',icon:'🌌',level:100,hp:150000,attack:600,defense:480,speed:240,type:'shadow',phases:3,coins:160000,material:'ancientscale',description:'The great destroyer at the edge of the map.'}
});
export const RAID_MATERIALS=Object.freeze({volcanicore:'Volcanic Ore',furycrystal:'Fury Crystal',skyshard:'Sky Shard',oceanheart:'Ocean Heart',ancienscale:'Ancient Scale',ancientscale:'Ancient Scale'});
const compact=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');

export function findRaidBoss(query){
 const key=compact(query);
 if(!key)return null;
 if(Object.hasOwn(RAID_BOSSES,key))return RAID_BOSSES[key];
 return Object.values(RAID_BOSSES).find(boss=>compact(boss.name)===key)||Object.values(RAID_BOSSES).find(boss=>compact(boss.name).includes(key)||boss.id.includes(key))||null;
}
export function isRaidBattle(battle){return battle?.kind==='raid';}
export function isRaidParticipant(battle,playerId){return Boolean(battle?.kind==='raid'&&battle.state==='fighting'&&battle.participants?.[playerId]);}
export function raidFainted(db,playerId){
 return Object.values(world(db).battles||{}).some(b=>b&&b.kind==='raid'&&b.participants?.[playerId]?.fainted);
}
function raidOf(db,group){const b=world(db).battles[group];return b?.kind==='raid'?b:null;}

function healthyLead(p){
 ensureCollection(p);
 let d=activeDragon(p);
 if(d)return d;
 for(let slot=1;slot<=6;slot++){
  const member=partyDragon(p,slot);
  if(member&&Number(member.hp)>0){p.activeDragonId=member.id;return member;}
 }
 return null;
}

export function raidStart(db,group,sender,bossQuery='',now=Date.now()){
 if(!group)return {error:'Raids run inside a WhatsApp group.'};
 const w=world(db);
 if(w.battles[group]||w.spawns[group])return {error:'This group is busy with another battle or spawn. Finish it first.'};
 const p=db.players?.[sender];
 if(!p)return {error:'Register as a rider first.'};
 const boss=findRaidBoss(bossQuery);
 if(!boss)return {error:'Unknown raid boss. Choose: '+Object.values(RAID_BOSSES).map(b=>b.name).join(', ')+'.'};
 if(!hasHealthyPartyMember(p))return {error:'You need a healthy dragon in your party to start a raid.'};
 const battle=createBattleState({kind:'raid',owner:sender,player:sender,bossId:boss.id,bossName:boss.name,hp:boss.hp,maxHp:boss.hp,phase:1,phaseCount:boss.phases,participants:{[sender]:{joinedAt:now,damage:0,bondSkillUsed:false}},order:[sender],turnIndex:0,round:1,state:'lobby',lobbyExpiresAt:now+RAID_LOBBY_MS,now});
 w.battles[group]=battle;
 return {ok:true,boss,battle};
}

export function raidJoin(db,group,sender,now=Date.now()){
 if(!group)return {error:'Raids run inside a WhatsApp group.'};
 const w=world(db),battle=raidOf(db,group);
 if(!battle)return {error:'No raid lobby is open in this group.'};
 if(battle.state!=='lobby')return {error:'The raid has already begun. Wait for the next raid.'};
 if(battle.lobbyExpiresAt<=now)return {error:'The raid lobby has expired.'};
 if(battle.participants[sender])return {error:'You already joined this raid.'};
 if(battle.order.length>=RAID_MAX_RIDERS)return {error:'This raid is full ('+RAID_MAX_RIDERS+' riders).'};
 const p=db.players?.[sender];
 if(!p)return {error:'Register as a rider first.'};
 if(!hasHealthyPartyMember(p))return {error:'You need a healthy dragon in your party to join.'};
 battle.participants[sender]={joinedAt:now,damage:0,bondSkillUsed:false};
 battle.order.push(sender);
 touchBattleState(battle,now);
 return {ok:true,bossName:battle.bossName,count:battle.order.length};
}

export function raidBegin(db,group,sender,now=Date.now()){
 const battle=raidOf(db,group);
 if(!battle)return {error:'No raid lobby is open in this group.'};
 if(battle.state!=='lobby')return {error:'This raid has already begun.'};
 if(battle.owner!==sender)return {error:'Only the raid leader can begin the fight.'};
 if(battle.lobbyExpiresAt<=now)return {error:'The raid lobby has expired.'};
 battle.state='fighting';
 delete battle.lobbyExpiresAt;
 touchBattleState(battle,now);
 return {ok:true,bossId:battle.bossId,bossName:battle.bossName,hp:battle.hp,maxHp:battle.maxHp,order:battle.order.slice()};
}

export function raidLeave(db,group,sender,now=Date.now()){
 const battle=raidOf(db,group);
 if(!battle)return {error:'No raid is running in this group.'};
 if(!battle.participants[sender])return {error:'You are not in this raid.'};
 if(battle.state!=='lobby')return {error:'You cannot leave a raid after the fight has started.'};
 delete battle.participants[sender];
 battle.order=battle.order.filter(id=>id!==sender);
 if(!battle.order.length){
  finishBattleState(battle,{now,reason:'raid-cancelled'});
  delete world(db).battles[group];
  return {cancelled:true};
 }
 if(battle.owner===sender)battle.owner=battle.order[0];
 touchBattleState(battle,now);
 return {ok:true,bossName:battle.bossName,count:battle.order.length};
}

function awardRaid(db,group,battle,now){
 const boss=RAID_BOSSES[battle.bossId]||Object.values(RAID_BOSSES).find(b=>b.id===battle.bossId)||{coins:8000,material:'ancientscale',name:battle.bossName};
 const entries=battle.order.map(id=>({id,damage:Math.max(0,Math.floor(Number(battle.participants[id]?.damage)||0))}));
 const totalDamage=entries.reduce((sum,e)=>sum+e.damage,0)||1;
 const top=entries.slice().sort((a,b)=>b.damage-a.damage)[0]?.id;
 const rewards=[];
 for(const entry of entries){
  const p=db.players?.[entry.id];
  if(!p)continue;
  const share=entry.damage/totalDamage;
  const coins=Math.max(50,Math.floor(boss.coins*share));
  const credit=creditCurrency(p,coins);
  p.raidWins=(Number(p.raidWins)||0)+1;
  p.raidDamageTotal=(Number(p.raidDamageTotal)||0)+entry.damage;
  const dragon=activeDragon(p);
  const bond=dragon?addBond(dragon,BOND_GAINS.raid):null;
  const reputation=recordReputation(p,'raidWin');
  const riderXp=awardRiderXp(p,Math.max(50,Math.floor(300*share)+50));
  recordQuest(p,'win');
  let material=null;
  const getsMaterial=entry.id===top||randomInt(100)<RAID_MATERIAL_CHANCE;
  if(getsMaterial&&canGiveItem(p,boss.material,1)&&giveItem(p,boss.material,1))material={id:boss.material,name:RAID_MATERIALS[boss.material]||boss.material};
  const guild=recordGuildEvent(db,entry.id,'raidWin',1,now);
  rewards.push({id:entry.id,damage:entry.damage,share:Math.round(share*100),coins:credit.error?0:coins,bond,reputation,riderXp,material,guild,top:entry.id===top});
 }
 finishBattleState(battle,{now,reason:'victory'});
 delete world(db).battles[group];
 return {won:true,bossName:battle.bossName,bossId:battle.bossId,hp:0,maxHp:battle.maxHp,phase:battle.phase,phaseCount:battle.phaseCount,totalDamage,rewards};
}

export function raidAttack(db,group,sender,input,now=Date.now()){
 const battle=raidOf(db,group);
 if(!battle)return {error:'No raid is running in this group. Start one with !raid start <boss>.'};
 if(battle.state!=='fighting')return {error:'The raid has not begun yet. The raid leader must use !raid begin.'};
 if(!battle.participants[sender])return {error:'You are not in this raid. Join during the lobby with !raid join.'};
 const current=battle.order[battle.turnIndex];
 if(current!==sender)return {error:'It is not your turn. Next attacker: @'+String(current).split('@')[0]+'.'};
 const p=db.players?.[sender];
 if(!p)return {error:'Register as a rider first.'};
 const dragon=healthyLead(p);
 if(!dragon)return {error:'You have no healthy party dragon. Heal with !heal or !rest.'};
 ensureMoves(dragon);
 const bondMode=String(input).toLowerCase()==='bond';
 let move=null,moves=[];
 if(bondMode){
  const skill=bondSkillFor(dragon);
  if(!skill)return {error:'Bond Skill is locked. Reach Soulbound bond (100) with this dragon.'};
  if(battle.participants[sender].bondSkillUsed)return {error:'This dragon already used its Bond Skill in this raid.'};
  move=skill;
  battle.participants[sender].bondSkillUsed=true;
 }else{
  const slot=Number(input);
  moves=colossusMoves(dragon)||dragon.moves||[];
  if(!Number.isInteger(slot)||slot<1||slot>moves.length)return {error:'Choose a move slot from 1 to '+moves.length+', or use bond.'};
  move=moves[slot-1];
  if(!spendMovePP(move))return {error:'🔋 '+move.name+' is out of PP! Choose another move.'};
 }
 recordMoveType(p,move.type);
 const bossBase=RAID_BOSSES[battle.bossId]||{attack:150,defense:120,speed:80,level:70};
 const attackerStats=effectiveDragonStats(p,dragon);
 const bossStats={attack:bossBase.attack*(1+0.15*(battle.phase-1)),defense:bossBase.defense,speed:bossBase.speed,level:bossBase.level};
 const accuracy=moveAccuracy(attackerStats,bossStats,move);
 const hit=randomInt(100)<accuracy;
 const damage=hit?damageEstimate(attackerStats,bossStats,move).damage:0;
 battle.hp=Math.max(0,battle.hp-damage);
 battle.participants[sender].damage+=damage;
 const fromPhase=battle.phase;
 while(battle.hp>0&&battle.phase<battle.phaseCount&&battle.hp<=battle.maxHp*(battle.phaseCount-battle.phase)/battle.phaseCount)battle.phase++;
 const phaseUp=battle.phase>fromPhase;
 touchBattleState(battle,now);
 if(battle.hp<=0)return awardRaid(db,group,battle,now);
 const phaseIndex=Math.max(0,battle.phase-1);
 const counterMove={name:PHASE_MOVES[phaseIndex]||PHASE_MOVES[PHASE_MOVES.length-1],power:55+battle.phase*20,accuracy:100,type:bossBase.type||'shadow'};
 const defenderStats=effectiveDragonStats(p,dragon);
 const counter=damageEstimate({...bossStats,attack:bossBase.attack*(1+0.2*(battle.phase-1))},defenderStats,counterMove);
 const counterDamage=Number(counter.damage)||0;
 dragon.hp=Math.max(0,(Number(dragon.hp)||0)-counterDamage);
 const fainted=dragon.hp<=0;
 if(fainted){delete p.activeDragonId;battle.participants[sender].fainted=true;}
 battle.turnIndex=(battle.turnIndex+1)%battle.order.length;
 if(battle.turnIndex===0)battle.round=(Number(battle.round)||1)+1;
 const nextPlayer=battle.order[battle.turnIndex];
 return {won:false,bossName:battle.bossName,bossId:battle.bossId,move:move.name,bondSkill:bondMode,damage,miss:!hit,hp:battle.hp,maxHp:battle.maxHp,phase:battle.phase,phaseCount:battle.phaseCount,fromPhase,phaseUp,counter:{damage:counterDamage,move:counterMove.name},dragonSpecies:dragon.species,dragonHp:dragon.hp,dragonMaxHp:dragon.maxHp,fainted,nextPlayer,round:battle.round,order:battle.order.slice()};
}

export function raidStatus(db,group){
 const battle=raidOf(db,group);
 if(!battle)return null;
 const rows=battle.order.map((id,index)=>{
  const p=db.players?.[id],participant=battle.participants[id]||{damage:0};
  return {id,index,join:index+1,name:p?.whatsappName||p?.username||String(id).split('@')[0],damage:participant.damage||0,bondSkillUsed:Boolean(participant.bondSkillUsed)};
 });
 const totalDamage=rows.reduce((sum,row)=>sum+row.damage,0)||1;
 return {bossName:battle.bossName,bossId:battle.bossId,state:battle.state,hp:battle.hp,maxHp:battle.maxHp,phase:battle.phase,phaseCount:battle.phaseCount,round:battle.round||1,owner:battle.owner,turn:battle.order[battle.turnIndex],order:battle.order.slice(),rows,totalDamage,lobbyExpiresAt:battle.lobbyExpiresAt};
}

export function raidProfile(db,playerId){
 const p=db.players?.[playerId];
 return {wins:Number(p?.raidWins)||0,damage:Number(p?.raidDamageTotal)||0};
}
