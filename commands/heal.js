import {updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {world} from '../lib/world-events.js';
import {raidFainted,isRaidParticipant} from '../lib/raids.js';
import {ensureMoves} from '../lib/moves.js';
export default {name:'heal',requiresStarter:true,description:'Heal every dragon in your party',async execute({sender,phone,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const activeBattle=Object.values(world(db).battles).some(b=>b&&(b.player===sender||b.opponent===sender||isRaidParticipant(b,sender)));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot heal during a battle. Finish, lose, or leave the battle first.'};
  if(raidFainted(db,sender))return {error:'💀 Your dragon fell in this raid. You cannot heal until the raid ends.'};
  ensureCollection(p);
  let healed=0;for(const d of p.dragons){if(!p.party.includes(d.id))continue;if(Number.isFinite(d.maxHp)&&d.maxHp>0){d.hp=d.maxHp;healed++;}ensureMoves(d);for(const m of d.moves||[])if(Number.isFinite(m.maxPP))m.pp=m.maxPP;}
  if(!healed)return {error:'No party dragons available to heal.'};
  return {healed};
 });
 return reply(result.error||'💚 *DRAGON SANCTUARY*\n━━━━━━━━━━━━\n🐉 Restored '+result.healed+' party dragon(s) to full HP and full move PP.\n🛖 Den dragons are not included in heal.');
}};