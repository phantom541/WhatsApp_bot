import {validateDatabaseShape} from './data-validation.js';
import {DUNGEONS} from './dungeons.js';
import {isColossusEntity} from './colossus-moves.js';
import {dragonSpeciesInfo} from './dragons.js';

const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const finite=(value,min=0)=>Number.isFinite(Number(value))&&Number(value)>=min;

export function inspectDatabase(db){
 const issues=[];
 const add=(area,message)=>issues.push({area,message});
 for(const error of validateDatabaseShape(db))add('database',error);
 if(!isRecord(db)||!isRecord(db.players))return {players:0,dragons:0,issues};
 const playerEntries=Object.entries(db.players);
 const globalOwners=new Map();
 let dragonCount=0;
 playerEntries.forEach(([,player],index)=>{
  const label='Player #'+(index+1);
  if(!isRecord(player))return;
  const dragons=Array.isArray(player.dragons)?player.dragons:[];
  const party=Array.isArray(player.party)?player.party:[];
  const den=Array.isArray(player.den)?player.den:[];
  dragonCount+=dragons.length;
  if(party.length>6)add(label,'Party exceeds the six-member limit.');
  const ids=new Map();
  for(const dragon of dragons){
   if(!isRecord(dragon)){add(label,'Collection contains a non-object creature record.');continue;}
   if(dragon.id==null||String(dragon.id).trim()==='')add(label,'A creature is missing its ownership ID.');
   else{
    const key=String(dragon.id);
    if(ids.has(key))add(label,'Duplicate creature ID detected in collection.');
    const previousOwner=globalOwners.get(key);
    if(previousOwner!==undefined&&previousOwner!==index)add(label,'Creature ID is also registered to another player.');
    else globalOwners.set(key,index);
    ids.set(key,dragon);
   }
   if(typeof dragon.species!=='string'||!dragon.species.trim())add(label,'A creature has no species name.');
   else if(!isColossusEntity(dragon)&&!dragonSpeciesInfo(dragon.species))add(label,'Creature species is missing from the active bestiary catalogue: '+dragon.species+'.');
   if(dragon.xp!==undefined&&(!Number.isSafeInteger(Number(dragon.xp))||Number(dragon.xp)<0))add(label,'Creature XP is not a safe non-negative integer.');
   if(dragon.evolutionStage!==undefined&&(!Number.isInteger(Number(dragon.evolutionStage))||Number(dragon.evolutionStage)<0||Number(dragon.evolutionStage)>3))add(label,'Creature evolution stage is outside the valid 0-3 range.');
   if(!finite(dragon.level,1)||Number(dragon.level)>100)add(label,'Creature level is outside the valid 1-100 range.');
   if(!finite(dragon.hp)||!finite(dragon.maxHp,1)||Number(dragon.hp)>Number(dragon.maxHp))add(label,'Creature HP is invalid or exceeds maximum HP.');
   for(const stat of ['attack','defense','speed'])if(!finite(dragon[stat],1))add(label,'Creature has an invalid '+stat+' stat.');
   {
    const expected=isColossusEntity(dragon)?6:4;
    if(!Array.isArray(dragon.moves))add(label,'Creature is missing its move loadout.');
    else {
     if(dragon.moves.length!==expected)add(label,'Creature move loadout has '+dragon.moves.length+' entries; expected '+expected+'.');
     for(const move of dragon.moves){
      if(!isRecord(move)||typeof move.name!=='string'||!move.name.trim()||!finite(move.pp)||!finite(move.maxPP,1)||Number(move.pp)>Number(move.maxPP))add(label,'Creature has a malformed move or PP value.');
     }
    }
   }
  }
  const rosterSeen=new Set();
  for(const [rosterName,roster] of [['party',party],['den',den]]){
   const local=new Set();
   for(const rawId of roster){
    const id=rawId&&typeof rawId==='object'?(rawId.id??rawId.dragonId??rawId.creatureId):rawId;
    const key=id==null?'':String(id);
    if(!key||!ids.has(key))add(label,rosterName+' contains an unknown creature reference.');
    if(local.has(key))add(label,rosterName+' contains a duplicate creature reference.');
    local.add(key);
    if(rosterSeen.has(key))add(label,'A creature appears in both party and den.');
    rosterSeen.add(key);
   }
  }
  for(const field of ['coins','bank'])if(player[field]!==undefined&&(!Number.isSafeInteger(Number(player[field]))||Number(player[field])<0))add(label,field+' balance is not a safe non-negative integer.');
  if(player.inventory!==undefined&&!Array.isArray(player.inventory))add(label,'Inventory is not an array.');
  else for(const item of player.inventory||[]){
   if(typeof item==='string'){if(!item.trim())add(label,'Inventory contains an empty item key.');}
   else if(!isRecord(item)||!(item.id||item.name)||!(item.quantity===undefined||Number.isSafeInteger(Number(item.quantity))&&Number(item.quantity)>0))add(label,'Inventory contains a malformed item entry.');
  }
  const inDungeon=player.activeDungeon!==undefined&&player.activeDungeon!==null;
  if(inDungeon&&!Object.hasOwn(DUNGEONS,player.activeDungeon))add(label,'Active dungeon key is unknown.');
  if(inDungeon&&(!Number.isInteger(Number(player.dungeonFloor))||Number(player.dungeonFloor)<1||Number(player.dungeonFloor)>15))add(label,'Active dungeon floor is outside the valid 1-15 range.');
  if(!inDungeon&&player.dungeonBattle)add(label,'Dungeon battle exists without an active dungeon.');
  if(player.dungeonBattle&&(!isRecord(player.dungeonBattle.enemy)||!finite(player.dungeonBattle.enemy.hp)||!finite(player.dungeonBattle.enemy.maxHp,1)||Number(player.dungeonBattle.enemy.hp)>Number(player.dungeonBattle.enemy.maxHp)||player.dungeonBattle.enemy.dungeonKey!==player.activeDungeon))add(label,'Dungeon battle enemy state is invalid or belongs to a different gate.');
 });
 return {players:playerEntries.length,dragons:dragonCount,issues};
}
