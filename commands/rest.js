import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {groupId,world} from '../lib/world-events.js';
const REST_COOLDOWN_MS=5*60_000;
export default {name:'rest',requiresStarter:true,description:'Restore your dragons after a cooldown',async execute({sender,phone,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players[sender];if(!p)return {error:'Register first.'};
  const group=groupId(message?.key?.remoteJid),battle=group&&world(db).battles[group];
  if(p.activeEncounter||p.dungeonBattle||(battle&&(battle.player===sender||battle.opponent===sender)))return {error:'⚔️ You cannot rest during a battle. Finish, lose, or leave the battle first.'};
  const now=Date.now(),role=roleOf(db,phone);
  if(!['mod','owner','creator'].includes(role)){const remaining=REST_COOLDOWN_MS-(now-(p.lastRestAt||0));if(remaining>0)return {error:'⏳ Rest again in '+Math.ceil(remaining/1000)+' seconds.'};}
  for(const d of p.dragons)d.hp=d.maxHp||d.hp;
  p.lastRestAt=now;return {healed:p.dragons.length};
 });
 return reply(result.error||'💚 Your '+result.healed+' dragon(s) are fully rested!');
}};