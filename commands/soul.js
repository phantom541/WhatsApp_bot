import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {SOUL_FRAGMENTS,SOUL_FRAGMENT_IDS,CLASS_FRAGMENT_COUNT,SOUL_ANCIENT_FRAGMENTS,ensureSoulFragments,fragmentCount,soulCollectionLines,soulLine,inheritSoulFragment,evolveSoulDragon,soulSecretReady} from '../lib/soul.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,60);

export default {name:'soul',aliases:['souls','fragments','fragment'],requiresStarter:true,description:'Collect, bind and evolve Dragon Soul Fragments',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 if(action==='help')return reply([
  '🌟 *DRAGON SOUL INHERITANCE*','',
  'Legendary battles, boss wins, level-100 milestones and fainting to a boss can drop a Soul Fragment.',
  'Fragment drops depend on the fallen dragon class. Species-exclusive fragments only fit that species.',
  '• '+prefix+'soul  · View your fragments and party souls',
  '• '+prefix+'soul bind <slot> <fragment>  · Bind a fragment to a party dragon',
  '• '+prefix+'soul evolve <slot>  · Unlock the secret Soulforged evolution',
  '• '+prefix+'soul info <slot>  · View one dragon soul',
  '',
  'Binding gives a hidden trait (+stat bonuses) and passes a unique ability (+12% damage on matching move type).',
  'Bind '+SOUL_ANCIENT_FRAGMENTS+' fragments to a dragon to awaken its Ancient form.',
  'Collect all '+CLASS_FRAGMENT_COUNT+' class fragments in your codex to unlock secret evolution.'
 ].join('\n'));
 if(action==='bind'||action==='inherit'){
  const slot=Number(args[1]),query=args.slice(2).join(' ');
  if(!Number.isInteger(slot)||slot<1||slot>6||!query)return reply('Usage: '+prefix+'soul bind <party slot 1-6> <fragment name>');
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   const dragon=partyDragon(p,slot);
   if(!dragon)return {error:'That party slot is empty.'};
   return {...inheritSoulFragment(p,dragon,query),slot,species:dragon.species};
  });
  if(r.error)return reply('🌟 *SOUL INHERITANCE*\n'+r.error);
  return reply([
   '✧ ═══ ◈ 𝐒𝐎𝐔𝐋 𝐈𝐍𝐇𝐄𝐑𝐈𝐓𝐀𝐍𝐂𝐄 ◈ ═══ ✧','',
   r.fragment.icon+' *'+clean(r.species)+'* inherited *'+clean(r.fragment.name)+'*!',
   '🧬 Hidden trait: *'+clean(r.trait.name)+'* ('+r.trait.description+')',
   '✦ Ability: '+clean(r.ability.name)+' (PWR '+r.ability.power+'  •  '+r.ability.accuracy+'%)',
   '📜 '+r.ability.description,
   r.ancientAwakened?'🏺 *ANCIENT AWAKENING!* The dragon awakens its ancient species (+8% ATK/DEF/SPD).':'',
   '',r.soul
  ].filter(Boolean).join('\n'));
 }
 if(action==='evolve'){
  const slot=Number(args[1]);
  if(!Number.isInteger(slot)||slot<1||slot>6)return reply('Usage: '+prefix+'soul evolve <party slot 1-6>');
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   const dragon=partyDragon(p,slot);
   if(!dragon)return {error:'That party slot is empty.'};
   return {...evolveSoulDragon(p,dragon),species:dragon.species};
  });
  if(r.error)return reply('🌟 *SOUL EVOLUTION*\n'+r.error);
  return reply(['✧ ═══ ◈ 𝐒𝐎𝐔𝐋𝐅𝐎𝐑𝐆𝐄𝐃 ◈ ═══ ✧','','✨ '+clean(r.species)+' reached its secret evolution!','🌟 Title: *'+clean(r.title)+'*','+12% ATK, DEF and SPD.','',r.soul].join('\n'));
 }
 if(action==='info'){
  const slot=Number(args[1]);
  if(!Number.isInteger(slot)||slot<1||slot>6)return reply('Usage: '+prefix+'soul info <party slot 1-6>');
  const dragon=partyDragon(p,slot);
  if(!dragon)return reply('That party slot is empty.');
  return reply(['🌟 *SOUL* — '+clean(dragon.species),soulLine(dragon),dragon.soulTitle?'🌟 Evolution: '+dragon.soulTitle:''].filter(Boolean).join('\n'));
 }
 const state=ensureSoulFragments(p);
 const lines=['✧ ═══ ◈ 𝐒𝐎𝐔𝐋 𝐅𝐑𝐀𝐆𝐌𝐄𝐍𝐓𝐒 ◈ ═══ ✧','','🎒 *Your fragments*'];
 const owned=soulCollectionLines(p);
 lines.push(...(owned.length?owned:['┃ No fragments yet. Defeat dungeon bosses, Colossi and Alpha dragons to find them.']));
 lines.push('','📖 Codex: '+state.codex.length+'/'+SOUL_FRAGMENT_IDS.length+(p.soulEvolutionUnlocked?'  •  ✅ Secret evolution unlocked':'  •  Collect all '+CLASS_FRAGMENT_COUNT+' class fragments'));
 lines.push('','🐉 *Party souls*');
 let any=false;
 for(let slot=1;slot<=6;slot++){
  const dragon=partyDragon(p,slot);
  if(!dragon)continue;
  any=true;
  lines.push('┃ '+slot+'. '+clean(dragon.species)+' — '+soulLine(dragon).replace('🌟 Soul: ',''));
 }
 if(!any)lines.push('Your party is empty.');
 lines.push('','⌬ '+prefix+'soul bind <slot> <fragment>  •  '+prefix+'soul evolve <slot>  •  '+prefix+'soul help');
 return reply(lines.join('\n'));
}};
