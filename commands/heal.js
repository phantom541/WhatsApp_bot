import {updateDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {roleOf} from '../lib/roles.js';
import {world} from '../lib/world-events.js';
import {ensureMoves} from '../lib/moves.js';
import {cooldownRemaining,setCooldown} from '../lib/cooldowns.js';
const COOLDOWN_MS=160_000;
export default {name:'heal',requiresStarter:true,description:'Heal every dragon in your party (160-second cooldown)',async execute({sender,phone,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const activeBattle=Object.values(world(db).battles).some(b=>b&&(b.player===sender||b.opponent===sender));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot heal during a battle. Finish, lose, or leave the battle first.'};
  ensureCollection(p);const now=Date.now(),role=roleOf(db,phone);
  if(!['mod','owner','creator'].includes(role)){const remaining=cooldownRemaining(p,'heal',COOLDOWN_MS,now,'lastPartyHealAt');if(remaining>0)return {error:'⏳ Healing available in '+Math.ceil(remaining/1000)+' seconds.'};}
  let healed=0;for(const d of p.dragons){if(!p.party.includes(d.id))continue;if(Number.isFinite(d.maxHp)&&d.maxHp>0){d.hp=d.maxHp;healed++;}ensureMoves(d);for(const m of d.moves||[])if(Number.isFinite(m.maxPP))m.pp=m.maxPP;}
  if(!healed)return {error:'No party dragons available to heal.'};
  setCooldown(p,'heal',COOLDOWN_MS,now,'lastPartyHealAt');return {healed};
 });
 return reply(result.error||'💚 *DRAGON SANCTUARY*\n━━━━━━━━━━━━\n🐉 Restored '+result.healed+' party dragon(s) to full HP and full move PP.\n⏳ Next heal: 160 seconds.');
}};