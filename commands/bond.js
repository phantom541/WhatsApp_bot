import {readDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {bondLine,bondTraitLine,bondSkillLine,awakeningLine,bondValue,bondTrait,BOND_MAX,AWAKEN_LEVEL} from '../lib/bond.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,50);

export default {name:'bond',aliases:['bonds','bondskills','skills'],description:'View dragon bond, trait, Bond Skill and Awakening status',async execute({sender,reply,args,prefix}){
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 if(!p.party?.length)return reply('🐉 Your party is empty. Add a dragon with '+prefix+'party or '+prefix+'recruit.');
 const action=String(args[0]||'').toLowerCase();
 if(action==='skills'||action==='skill'||action==='bondskills'){
  const lines=['✦ *BOND SKILLS*','','A dragon unlocks its Bond Skill at Soulbound (bond '+BOND_MAX+').','Use it once per wild battle with '+prefix+'battlefight bond, or once per raid with '+prefix+'raid attack bond.','Awakening raises Bond Skill power.'];
  const unlocked=[];
  for(let slot=1;slot<=6;slot++){
   const d=partyDragon(p,slot);
   if(!d)continue;
   const trait=bondTrait(d),skill=bondSkillLine(d);
   lines.push('┃ '+slot+'. '+clean(d.species)+' — '+trait.icon+' '+trait.name+'  •  '+skill);
   if(bondValue(d)>=BOND_MAX)unlocked.push(slot);
  }
  if(!unlocked.length)lines.push('','No party dragon is Soulbound yet. Win battles with your dragon to raise bond.');
  return reply(lines.join('\n'));
 }
 const slot=Number(args[0]);
 if(Number.isInteger(slot)&&slot>=1&&slot<=6&&args.length){
  const d=partyDragon(p,slot);
  if(!d)return reply('That party slot is empty.');
  return reply(['🐉 *'+clean(d.species)+'* — Bond details','',bondLine(d),bondTraitLine(d),bondSkillLine(d),(awakeningLine(d)||'✨ Awakening: locked — needs level '+AWAKEN_LEVEL+' and Soulbound bond ('+BOND_MAX+'/100)'),'','⌬ Train with '+prefix+'battlefight bond when Soulbound. Awaken with '+prefix+'awaken '+slot+'.'].join('\n'));
 }
 const lines=['💞 *DRAGON BOND*',''];
 for(let s=1;s<=6;s++){
  const d=partyDragon(p,s);
  if(!d)continue;
  const trait=bondTrait(d);
  lines.push('┃ '+s+'. '+clean(d.species)+' — '+bondLine(d).replace('💞 ','')+'  •  '+trait.icon+' '+trait.name+(d.awakened?'  •  ✨ '+d.awakeningPath:''));
 }
 lines.push('','⌬ '+prefix+'bond <slot> for details  •  '+prefix+'bondskills for Bond Skills');
 return reply(lines.join('\n'));
}};
