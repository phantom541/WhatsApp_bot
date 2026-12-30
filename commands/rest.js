import {updateDatabase} from '../lib/database.js';
import {world} from '../lib/world-events.js';
import {ensureMoves} from '../lib/moves.js';
export default {name:'rest',requiresStarter:true,description:'Restore your dragons',async execute({sender,phone,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players[sender];if(!p)return {error:'Register first.'};
  const activeBattle=Object.values(world(db).battles).some(b=>b&&(b.player===sender||b.opponent===sender));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot rest during a battle. Finish, lose, or leave the battle first.'};
  for(const d of p.dragons){d.hp=d.maxHp||d.hp;ensureMoves(d);for(const m of d.moves||[])if(Number.isFinite(m.maxPP))m.pp=m.maxPP;}
  return {healed:p.dragons.length};
 });
 return reply(result.error||'💚 Your '+result.healed+' dragon(s) are fully rested! HP and all move PP restored.');
}};