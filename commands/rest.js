import {updateDatabase} from '../lib/database.js';
import {world} from '../lib/world-events.js';
import {raidFainted,isRaidParticipant} from '../lib/raids.js';
import {ensureMoves} from '../lib/moves.js';
import {ensureCollection} from '../lib/collection.js';
import {card} from '../lib/theme.js';

export default {name:'rest',requiresStarter:true,description:'Restore your party dragons (den dragons are not included)',async execute({sender,reply,message}){
 const result=await updateDatabase(db=>{
  const p=db.players?.[sender];if(!p)return {error:'Register first.'};
  const activeBattle=Object.values(world(db).battles).some(b=>b&&(b.player===sender||b.opponent===sender||isRaidParticipant(b,sender)));
  if(p.activeEncounter||p.dungeonBattle||activeBattle)return {error:'⚔️ You cannot rest during a battle. Finish, lose, or leave the battle first.'};
  if(raidFainted(db,sender))return {error:'💀 Your dragon fell in this raid. You cannot rest until the raid ends.'};
  ensureCollection(p);
  const party=[];
  for(const id of p.party){
   const d=p.dragons.find(x=>x&&String(x.id)===String(id));
   if(!d)continue;
   d.hp=d.maxHp||d.hp;ensureMoves(d);for(const m of d.moves||[])if(Number.isFinite(m.maxPP))m.pp=m.maxPP;
   party.push(d);
  }
  if(!party.length)return {error:'Your party is empty. Move a dragon from the den first.'};
  return {healed:party.length};
 });
 if(result.error)return reply('🐉 *DRAGON REST*\n'+result.error);
 return reply(card('DRAGON REST',[
  '💚 Your '+result.healed+' party dragon(s) are fully rested!',
  '❤️ HP and all move PP restored.',
  '🛖 Den dragons are not included in rest.'
 ]));
}};
