import {groupId,world,touchBattle,endBattle} from '../lib/world-events.js';
import {updateDatabase} from '../lib/database.js';
import {useSupply} from '../lib/item-effects.js';
import {enemyTurn} from '../lib/combat.js';
import {activeDragon,partyDragon} from '../lib/collection.js';
import {raidFainted,isRaidParticipant} from '../lib/raids.js';
import {isPvpParticipant} from '../lib/pvp.js';
const RAID_HEAL_ITEMS=['potion','superpotion','hyperpotion','maxpotion','revive','maxrevive','staminabrew'];
export default {name:'use',aliases:['useitem'],requiresStarter:true,description:'Use supplies, training goods and dungeon rewards',async execute({sender,reply,args,prefix,message}){
 const key=(args[0]||'').toLowerCase().replace(/[-_]/g,''),slot=args[1]===undefined?0:Number(args[1]);
 if(!key||!Number.isInteger(slot)||slot<0||slot>6)return reply('Usage: '+prefix+'useitem <item> [party slot 1-6]. Omit the slot to target your active dragon.');
 const r=await updateDatabase(db=>{
  const p=db.players[sender],group=groupId(message.key.remoteJid),battle=group?world(db).battles[group]:null,inBattle=Boolean(p.activeEncounter);
  if(p.dungeonBattle)return {error:'Finish the current dungeon turn first. Dungeon rewards and training items must be used between floors.'};
  if(isPvpParticipant(battle,sender)||isRaidParticipant(battle,sender))return {error:'⚔️ Items cannot be used during a PvP duel or raid. Finish your turn with an attack or switch.'};
  if(battle&&battle.player!==sender&&!(battle.kind==='raid'&&battle.state==='lobby'&&battle.participants?.[sender]))return {error:'Another player is battling in this group.'};
  if(RAID_HEAL_ITEMS.includes(key)&&raidFainted(db,sender))return {error:'💀 Your dragon fell in this raid. You cannot heal until the raid ends.'};
  if(inBattle&&slot>0&&partyDragon(p,slot)?.id!==activeDragon(p)?.id)return {error:'During battle, use items on the active dragon only.'};
  const result=useSupply(p,key,slot);
  if(result.error)return result;
  if(inBattle){if(group)touchBattle(db,group,sender);result.turn=enemyTurn(p,p.activeEncounter);if(result.turn.lost&&group)endBattle(db,group);}
  return result;
 });
 if(r.error)return reply(r.error);
 return reply('🎒 Used '+key+' on '+r.dragon+'. HP: '+r.hp+'/'+r.maxHp+'. Effect: '+r.effect+'.'+(r.turn?' Turn ended. '+(r.turn.lost?'Defeat, +'+(r.turn.xp||0)+' XP.':'Enemy dealt '+r.turn.damage+' damage.'):'')); 
}};