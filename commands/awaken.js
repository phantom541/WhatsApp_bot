import {updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {awakenDragon,canAwaken,bondTraitLine,bondSkillLine,AWAKEN_LEVEL} from '../lib/bond.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,50);

export default {name:'awaken',requiresStarter:true,description:'Awaken a level 100 dragon with Soulbound bond',async execute({sender,reply,args,prefix}){
 const slot=Number(args[0]);
 if(!Number.isInteger(slot)||slot<1||slot>6)return reply('Usage: '+prefix+'awaken <party slot 1-6>\nAwakening needs dragon level '+AWAKEN_LEVEL+' and Soulbound bond (100/100).');
 const r=await updateDatabase(db=>{
  const p=db.players?.[sender];
  if(!p)return {error:'Register first with '+prefix+'register.'};
  ensureCollection(p);
  const d=partyDragon(p,slot);
  if(!d)return {error:'That party slot is empty.'};
  const check=canAwaken(d);
  if(check.error)return {error:check.error};
  const result=awakenDragon(d);
  if(result.error)return result;
  return {species:clean(d.species),path:result.path,skill:bondSkillLine(d),trait:bondTraitLine(d),level:d.level};
 });
 if(r.error)return reply('✨ *AWAKENING* \n'+r.error);
 return reply([
  '✧ ═══ ◈ 𝐀𝐖𝐀𝐊𝐄𝐍𝐈𝐍𝐆 ◈ ═══ ✧',
  '',
  '🐉 *'+r.species+'* has awakened!',
  '👑 Form: *'+r.path+'*',
  '📈 Level: '+r.level,
  r.trait,
  '✦ '+r.skill,
  '',
  '✨ Permanent bonus: +10% ATK, DEF and SPD.',
  '_Bond Skill power is now 260._'
 ].join('\n'));
}};
