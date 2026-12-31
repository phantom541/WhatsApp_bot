import {readDatabase,updateDatabase} from '../lib/database.js';
import {ensureCollection,partyDragon} from '../lib/collection.js';
import {BREED_MIN_LEVEL,BREED_MIN_BOND,BREED_COST,BREED_COOLDOWN_MS,BREED_MAX_EGGS,EGG_HATCH_MS,breedDragons,genomeLine,mutationLine,eggLine,parentEligibility,mutationOf} from '../lib/genetics.js';
import {bondLine,bondTraitLine,bondValue} from '../lib/bond.js';

const clean=value=>String(value||'').replace(/[\r\n*_~`]/g,' ').slice(0,50);
const leftText=ms=>{const total=Math.max(1,Math.ceil(ms/1000));if(total<60)return total+'s';const m=Math.floor(total/60),s=total%60;return m+'m'+(s?' '+s+'s':'');};

export default {name:'breed',aliases:['breeding'],requiresStarter:true,description:'Breed two party dragons and hatch eggs with genes and mutations',async execute({sender,reply,args,prefix}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='help')return reply([
  '🧬 *DRAGON BREEDING*','',
  'Breed two healthy party dragons to make an egg. Each parent needs level '+BREED_MIN_LEVEL+' and Trusted bond ('+BREED_MIN_BOND+').',
  'Breeding costs '+BREED_COST.toLocaleString('en-US')+' Berries and has a '+Math.round(BREED_COOLDOWN_MS/60000)+'-minute cooldown.',
  'An egg hatches after '+Math.round(EGG_HATCH_MS/60000)+' minute(s). You can hold up to '+BREED_MAX_EGGS+' eggs.',
  '',
  '• '+prefix+'breed  · View parents and eggs',
  '• '+prefix+'breed <slotA> <slotB>  · Breed two party dragons',
  '• '+prefix+'breed info <slot>  · View a dragon genome and mutation',
  '• '+prefix+'hatch  · Hatch ready eggs',
  '',
  'Children inherit genes and one parent trait. A mutation is rare and gives a small permanent bonus.'
 ].join('\n'));
 if(action==='info'){
  const slot=Number(args[1]);
  const db=await readDatabase(),p=db.players?.[sender];
  if(!p)return reply('Register first with '+prefix+'register.');
  ensureCollection(p);
  const d=partyDragon(p,slot);
  if(!d)return reply('Usage: '+prefix+'breed info <party slot 1-6>');
  const mutation=mutationOf(d);
  return reply([
   '🧬 *GENETICS* — '+clean(d.species),
   'Party slot: '+slot,
   bondLine(d),bondTraitLine(d),genomeLine(d),
   mutationLine(d)||'Mutation: none',
   d.parents?'Parents: '+clean(d.parents.a?.species||'Unknown')+' + '+clean(d.parents.b?.species||'Unknown'):'Origin: wild or starter'
  ].join('\n'));
 }
 if(args.length>=2){
  const r=await updateDatabase(db=>{
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   return breedDragons(p,args[0],args[1]);
  });
  if(r.error)return reply('🧬 *BREEDING*\n'+r.error);
  return reply([
   '🥚 *EGG LAID*','',
   'Species: *'+clean(r.species)+'*',
   'Trait: '+r.trait,
   'Genes: '+['attack','defense','speed'].map(k=>k.slice(0,3).toUpperCase()+' '+(r.genome[k]>=0?'+':'')+r.genome[k]).join(' • '),
   r.mutation?r.mutation.icon+' Mutation: *'+r.mutation.name+'* ('+r.mutation.description+')':'Mutation: none this time',
   '',
   '💰 Cost: '+r.cost.toLocaleString('en-US')+' Berries  •  Pouch: '+r.coins.toLocaleString('en-US'),
   '⏳ Hatches in '+leftText(r.hatchAt-Date.now())+'. Use '+prefix+'hatch when ready.'
  ].join('\n'));
 }
 const db=await readDatabase(),p=db.players?.[sender];
 if(!p)return reply('Register first with '+prefix+'register.');
 ensureCollection(p);
 const lines=['🧬 *DRAGON BREEDING*','', '*Party dragons*'];
 let any=false;
 for(let slot=1;slot<=6;slot++){
  const d=partyDragon(p,slot);
  if(!d)continue;
  any=true;
  const problem=parentEligibility(d);
  lines.push('┃ '+slot+'. '+clean(d.species)+' — Lv '+d.level+' • Bond '+bondValue(d)+'/'+100+(problem?'  •  '+problem:'  •  ✅ ready'));
 }
 if(!any)lines.push('Your party is empty.');
 const now=Date.now();
 lines.push('','*Eggs* '+((p.eggs||[]).length)+'/'+BREED_MAX_EGGS);
 if(Array.isArray(p.eggs)&&p.eggs.length)for(const egg of p.eggs)lines.push('┃ '+eggLine(egg,now));
 else lines.push('┃ No eggs yet.');
 const cooldown=p.lastBreedAt&&now-p.lastBreedAt<BREED_COOLDOWN_MS?'  •  Rest: '+leftText(BREED_COOLDOWN_MS-(now-p.lastBreedAt)):'';
 lines.push('','⌬ '+prefix+'breed <slotA> <slotB>  •  Cost '+BREED_COST.toLocaleString('en-US')+' Berries'+cooldown,'⌬ '+prefix+'breed info <slot>  •  '+prefix+'hatch');
 return reply(lines.join('\n'));
}};
