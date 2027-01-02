import {randomUUID} from 'node:crypto';
import {createBattleState} from './battle-state.js';
import {dungeonEnemy} from './dungeon-combat.js';
import {ensureCollection,setBattleLead,partyDragon} from './collection.js';
import {world,beginBattle,endBattle} from './world-events.js';

export const DUNGEON_PARTY_LIMIT=4;
const groupValid=group=>typeof group==='string'&&group.endsWith('@g.us');
function stores(db){
 db.dungeonParties=db.dungeonParties&&typeof db.dungeonParties==='object'?db.dungeonParties:{};
 db.dungeonRuns=db.dungeonRuns&&typeof db.dungeonRuns==='object'?db.dungeonRuns:{};
 return {parties:db.dungeonParties,runs:db.dungeonRuns};
}
function playerName(player){
 return String(player?.whatsappName||player?.username||'Rider').replace(/[\r\n*_~]/g,' ').slice(0,40);
}
function canJoin(player,gate,floor){
 if(!player)return 'Register first.';
 if(player.activeEncounter||player.pendingRecruit)return 'Finish your current wild encounter or recruitment first.';
 if(player.activeDungeon!==gate)return 'Enter the same dungeon first with !dungeon enter '+gate+'.';
 if(Number(player.dungeonFloor||1)!==floor)return 'All party members must be on the same dungeon floor.';
 if(player.dungeonBattle||player.pendingBattleSwitch)return 'Finish your current battle first.';
 ensureCollection(player);
 const lead=partyDragon(player,1);
 if(!lead||Number(lead.hp)<=0)return 'Your first party slot needs a healthy dragon or Colossus. Use !swap <slot> before joining.';
 return null;
}
export function createDungeonParty(db,group,leaderId){
 if(!groupValid(group))return {error:'Dungeon parties can only be created inside a WhatsApp group.'};
 const {parties,runs}=stores(db);
 if(parties[group]||runs[group]||world(db).battles[group])return {error:'This group already has an active party, dungeon run, or battle.'};
 if(Object.values(parties).some(other=>other.members?.includes(leaderId)))return {error:'You already belong to another open dungeon party.'};
 const player=db.players?.[leaderId];
 if(!player?.activeDungeon)return {error:'Enter a dungeon first with !dungeon enter <gate>.'};
 const invalid=canJoin(player,player.activeDungeon,Number(player.dungeonFloor)||1);
 if(invalid)return {error:invalid};
 parties[group]={id:randomUUID(),group,leader:leaderId,gate:player.activeDungeon,floor:Number(player.dungeonFloor)||1,members:[leaderId],createdAt:Date.now()};
 return {ok:true,party:structuredClone(parties[group])};
}
export function joinDungeonParty(db,group,playerId){
 if(!groupValid(group))return {error:'Dungeon parties can only be joined inside a WhatsApp group.'};
 const {parties,runs}=stores(db),party=parties[group];
 if(!party||runs[group])return {error:'There is no open dungeon party in this group.'};
 if(party.members.includes(playerId))return {error:'You are already in this dungeon party.'};
 if(party.members.length>=DUNGEON_PARTY_LIMIT)return {error:'Dungeon parties are limited to '+DUNGEON_PARTY_LIMIT+' riders.'};
 const invalid=canJoin(db.players?.[playerId],party.gate,party.floor);
 if(invalid)return {error:invalid};
 if(Object.values(parties).some(other=>other.group!==group&&other.members.includes(playerId)))return {error:'You already belong to another dungeon party.'};
 party.members.push(playerId);
 return {ok:true,party:structuredClone(party)};
}
export function leaveDungeonParty(db,group,playerId){
 const {parties,runs}=stores(db),party=parties[group];
 if(!party||runs[group])return {error:'There is no open party to leave. A running expedition cannot be edited.'};
 if(!party.members.includes(playerId))return {error:'You are not in this dungeon party.'};
 party.members=party.members.filter(id=>id!==playerId);
 if(party.leader===playerId)party.leader=party.members[0]||null;
 if(!party.members.length)delete parties[group];
 return {ok:true,party:party.members.length?structuredClone(party):null,disbanded:!party.members.length};
}
export function dungeonPartyInfo(db,group){
 const party=db?.dungeonParties?.[group];
 if(!party)return null;
 return {...structuredClone(party),members:party.members.map(id=>({id,name:playerName(db.players?.[id]),leader:id===party.leader}))};
}
export function startDungeonParty(db,group,leaderId,now=Date.now()){
 if(!groupValid(group))return {error:'Start the dungeon party from its WhatsApp group.'};
 const {parties,runs}=stores(db),party=parties[group];
 if(!party)return {error:'Create a party first with !dungeon party create.'};
 if(party.leader!==leaderId)return {error:'Only the dungeon party leader can start the run.'};
 if(party.members.length<2)return {error:'Invite at least one more rider with !dungeon party join.'};
 if(runs[group]||world(db).battles[group])return {error:'A battle or dungeon run is already active in this group.'};
 const eligible=[];
 for(const memberId of party.members){
  const player=db.players?.[memberId];
  const invalid=canJoin(player,party.gate,party.floor);
  if(invalid)return {error:playerName(player)+': '+invalid};
  const lead=setBattleLead(player);
  if(!lead)return {error:playerName(player)+' needs a healthy dragon in Party Position 1.'};
  eligible.push(memberId);
 }
 if(!beginBattle(db,group,leaderId,'dungeon-party',now))return {error:'This group is busy.'};
 const enemy=dungeonEnemy(party.gate,party.floor);
 const run=createBattleState({
  kind:'dungeon-party',id:randomUUID(),group,leader:leaderId,dungeonKey:party.gate,floor:party.floor,now,
  participants:eligible,actions:Object.fromEntries(eligible.map(id=>[id,0])),
  out:[],enemy,createdAt:now
 },now);
 runs[group]=run;
 const battle=world(db).battles[group];battle.members=eligible.slice();battle.runId=run.id;
 for(const memberId of eligible){
  const player=db.players[memberId];
  player.dungeonBattle={kind:'dungeon-party',runId:run.id,enemy:structuredClone(enemy)};
  player.dungeonRunId=run.id;
 }
 return {ok:true,run:structuredClone(run),party:structuredClone(party)};
}
export function endDungeonParty(db,group,reason='completed',keepParty=false){
 const {parties,runs}=stores(db),run=runs[group];
 if(!run)return false;
 for(const playerId of run.participants||[]){
  const player=db.players?.[playerId];if(!player)continue;
  player.dungeonBattle=null;delete player.dungeonRunId;
  if(reason==='failed'){player.activeDungeon=null;player.dungeonFloor=0;delete player.pendingBattleSwitch;}
 }
 endBattle(db,group,reason);
 delete runs[group];if(!keepParty)delete parties[group];
 return true;
}
export function activeDungeonPartyRun(db,group,playerId){
 const run=db?.dungeonRuns?.[group];
 return run&&run.participants?.includes(playerId)?run:null;
}
