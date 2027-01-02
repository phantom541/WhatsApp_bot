import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {SOVEREIGN_TRIALS,attemptSovereignTrial,sovereignLine,trialLine,SOVEREIGN_BONUS} from '../lib/sovereigns.js';
import {guildEventLines} from '../lib/guild-progression.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,50);

export default {name:'sovereign',aliases:['sovereigns','trial','trials'],requiresStarter:true,description:'Face legendary Sovereign trials with an awakened dragon',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help'){
  return reply([
   '👑 *DRAGON SOVEREIGNS*','',
   'An awakened level 100 dragon with Soulbound bond can face a legendary trial alone.',
   'Each trial costs one raid material. On victory the dragon becomes a Sovereign and gains +'+Math.round(SOVEREIGN_BONUS*100)+'% ATK, DEF and SPD.',
   'On defeat the material is lost and the dragon drops to 1 HP.',
   '',
   '• '+prefix+'sovereign  · View trials and requirement status',
   '• '+prefix+'sovereign <party slot> <trial>  · Attempt a trial',
   '',
   'Trials: '+Object.values(SOVEREIGN_TRIALS).map(t=>t.id+' ('+t.name+')').join(', ')
  ].join('\n'));
 }
 if(args.length>=2&&Number.isInteger(Number(args[0]))){
  const slot=Number(args[0]),trialQuery=args.slice(1).join(' ');
  const r=await updateDatabase(db=>attemptSovereignTrial(db,sender,slot,trialQuery));
  if(r.error)return reply('👑 *SOVEREIGN TRIAL*\n'+r.error);
  if(r.won){
   const lines=[
    '✧ ═══ ◈ 𝐒𝐎𝐕𝐄𝐑𝐄𝐈𝐆𝐍 𝐀𝐖𝐀𝐊𝐄𝐍𝐒 ◈ ═══ ✧','',
    '👑 *'+clean(r.species)+'* passed the *'+r.trialName+'*!',
    '🏆 Title: *'+r.title+'*',
    '💥 Damage dealt: '+r.damageDealt.toLocaleString('en-US')+'  •  Damage taken: '+r.damageTaken.toLocaleString('en-US'),
    '🍓 Berries: +'+r.coins.toLocaleString('en-US'),
    '✨ Rider XP: +'+r.riderXp,
    r.reputation?.length?'🎖️ Reputation: '+r.reputation.map(x=>x.name+' +'+x.amount).join(', '):'',
    r.sovereignLine,
    '',
    'Permanent bonus: +'+Math.round(SOVEREIGN_BONUS*100)+'% ATK, DEF and SPD.'
   ];
   lines.push(...guildEventLines(r.guildEvent));
   return reply(lines.filter(Boolean).join('\n'));
  }
  return reply([
   '✧ ═══ ◈ 𝐓𝐑𝐈𝐀𝐋 𝐅𝐀𝐈𝐋𝐄𝐃 ◈ ═══ ✧','',
   '💀 *'+clean(r.species)+'* could not defeat the *'+r.trialName+'*.',
   '💥 Damage dealt: '+r.damageDealt.toLocaleString('en-US')+'  •  Boss HP left: '+r.bossHp.toLocaleString('en-US')+'/'+r.bossMaxHp.toLocaleString('en-US'),
   '🧪 Used: 1 '+r.material,
   r.message,'',
   '😴 Heal with '+prefix+'heal or '+prefix+'rest, then try again.'
  ].join('\n'));
 }
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 const lines=['👑 *SOVEREIGN TRIALS*','','Use your awakened level 100 Soulbound dragon to earn a Sovereign title. Each trial uses one raid material.',''];
 for(const trial of Object.values(SOVEREIGN_TRIALS))lines.push(trialLine(trial,p),'');
 lines.push('*Your party*');
 let any=false;
 for(let slot=1;slot<=6;slot++){
  const d=partyDragon(p,slot);
  if(!d)continue;
  any=true;
  lines.push('┃ '+slot+'. '+clean(d.species)+' — Lv '+d.level+' • Bond '+(Number(d.bond)||0)+'/100'+(d.sovereign?'  •  👑 '+d.sovereignTitle:d.awakened?'  •  ✨ Awakened':''));
 }
 if(!any)lines.push('Your party is empty.');
 lines.push('','⌬ '+prefix+'sovereign <party slot> <trial>  •  Example: '+prefix+'sovereign 1 ashen');
 return reply(lines.join('\n'));
}};
