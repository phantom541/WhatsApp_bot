import {createBattleState,touchBattleState,finishBattleState} from './battle-state.js';
export const SPAWN_LIFETIME=300000,SPAWN_PROTECTION=120000,BATTLE_IDLE=120000,COLOSSUS_INTERVAL=259200000;
export function groupId(jid){return jid?.endsWith('@g.us')?jid:null}
export function world(db){const w=db.worldEvents ||= {};w.spawns ||= {};w.battles ||= {};w.lastColossusAt ||= 0;return w}
export function expireWorld(db,now=Date.now()){
 const w=world(db),events=[];
 const spawnSnapshot=Object.entries(w.spawns);
 for(const [group,b] of Object.entries(w.battles)){
  if(b.kind==='dungeon-party'){
   if(now-b.lastActionAt>=BATTLE_IDLE){
    finishBattleState(b,{now,reason:'idle-timeout'});delete w.battles[group];delete w.spawns[group];
    const run=db.dungeonRuns?.[group];
    for(const playerId of run?.participants||[]){const p=db.players?.[playerId];if(p){p.dungeonBattle=null;p.activeDungeon=null;p.dungeonFloor=0;delete p.dungeonRunId;delete p.pendingBattleSwitch;}}
    delete db.dungeonRuns?.[group];delete db.dungeonParties?.[group];
    events.push({group,text:'🏰 Co-op dungeon run abandoned after two minutes without an action. All riders were removed from the run.'});
   }
   continue;
  }
  if(b.kind==='raid'){
   const lobbyExpired=b.state==='lobby'&&Number(b.lobbyExpiresAt)<=now;
   if(lobbyExpired||now-b.lastActionAt>=BATTLE_IDLE){
    finishBattleState(b,{now,reason:lobbyExpired?'raid-lobby-closed':'raid-escaped'});
    delete w.battles[group];delete w.spawns[group];
    events.push({group,text:lobbyExpired?'🏰 Raid lobby closed: the riders did not begin in time.':'🐉 Raid failed: *'+(b.bossName||'The boss')+'* escaped after two minutes without an action.'});
   }
   continue;
  }
  if(now-b.lastActionAt>=BATTLE_IDLE){
   finishBattleState(b,{now,reason:'idle-timeout'});
   delete w.battles[group];delete w.spawns[group];
   const p=db.players?.[b.player];
   if(p){
    if(b.kind==='wild')p.activeEncounter=null;
    else if(b.kind==='dungeon'){p.dungeonBattle=null;p.activeDungeon=null;p.dungeonFloor=0;}
   }
   events.push({group,text:b.kind==='pvp'?'⚔️ PvP battle cancelled: two minutes of inactivity.':'🏃 Battle abandoned: the enemy fled after two minutes without an action.'});
  }
 }
 for(const [group,s] of spawnSnapshot){
  if(w.spawns[group]!==s)continue;
  if(s.expiresAt<=now&&!w.battles[group]){
   delete w.spawns[group];
   events.push({group,text:'💨 '+s.species+' disappeared after five minutes.'});
  }else if(!s.publicAnnounced&&s.protectedUntil<=now){
   s.publicAnnounced=true;
   events.push({group,text:'📢 '+s.species+' is now open to everyone! It still disappears at the five-minute mark unless battling.'});
  }
 }
 return events
}
export function createSpawn(db,group,encounter,owner,protectedSpawn=false,now=Date.now()){const w=world(db);if(w.spawns[group]||w.battles[group])return false;w.spawns[group]={...encounter,owner,createdAt:now,expiresAt:now+SPAWN_LIFETIME,protectedUntil:now+(protectedSpawn?SPAWN_PROTECTION:0),publicAnnounced:!protectedSpawn};return true}
export function claimEncounter(db,group,sender,now=Date.now()){const w=world(db),s=w.spawns[group];if(!s)return {error:'No dragon is currently spawned in this group.'};if(w.battles[group]&&w.battles[group].player!==sender)return {error:'Another player is already battling in this group.'};if(s.protectedUntil>now&&s.owner!==sender)return {error:'This dragon is reserved for its spawner for '+Math.ceil((s.protectedUntil-now)/1000)+' more seconds.'};if(s.expiresAt<=now&&!w.battles[group])return {error:'This dragon has already disappeared.'};return {encounter:s}}
export function beginBattle(db,group,sender,kind='wild',now=Date.now()){const w=world(db),b=w.battles[group];if(b&&b.player!==sender)return false;w.battles[group]=createBattleState({player:sender,kind,now});return true}
export function touchBattle(db,group,sender,now=Date.now()){const b=world(db).battles[group];if(b&&(b.player===sender||b.members?.includes(sender))){return touchBattleState(b,now)}return false}
export function touchBattleAfterAction(db,group,sender,result,now=Date.now()){if(result?.error)return false;return touchBattle(db,group,sender,now)}
export function endBattle(db,group,reason='completed',now=Date.now()){const w=world(db),battle=w.battles[group];if(battle)finishBattleState(battle,{now,reason});delete w.battles[group];delete w.spawns[group]}
