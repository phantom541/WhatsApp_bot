import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {world} from '../lib/world-events.js';
import {ensureMoves} from '../lib/moves.js';
import {cooldownRemaining,setCooldown} from '../lib/cooldowns.js';
const REST_COOLDOWN_MS=5*60_000;
export default {name:'rest',requiresStarter:true,description:'Restore your dragons after a cooldown',async execute({sender,phone,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players[sender];if(!p)return {error:'Register first.'};
  const activeBattle=Object.values(world(db).battles).some(b=>b&&(b.player===sender||b.opponent===sender));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot rest during a battle. Finish, lose, or leave the battle first.'};
  const now=Date.now(),role=roleOf(db,phone);
  if(!['mod','owner','creator'].includes(role)){const remaining=cooldownRemaining(p,'rest',REST_COOLDOWN_MS,now,'lastRestAt');if(remaining>0)return {error:'⏳ Rest again in '+Math.ceil(remaining/1000)+' seconds.'};}
  for(const d of p.dragons){d.hp=d.maxHp||d.hp;ensureMoves(d);for(const m of d.moves||[])if(Number.isFinite(m.maxPP))m.pp=m.maxPP;}
  setCooldown(p,'rest',REST_COOLDOWN_MS,now,'lastRestAt');return {healed:p.dragons.length};
 });
 return reply(result.error||'💚 Your '+result.healed+' dragon(s) are fully rested! HP and all move PP restored.');
}};