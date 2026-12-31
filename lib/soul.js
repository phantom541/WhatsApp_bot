// Dragon Soul Inheritance: legendary battles and level-100 milestones drop Soul Fragments.
// Fragments unlock hidden traits, pass an ability to another dragon, awaken ancient species
// and, when a rider completes the codex, unlock a secret evolution.
import {randomInt} from 'node:crypto';

const CLASS_KEYS=Object.freeze({strike:'strike',stoker:'stoker',boulder:'boulder',mystery:'mystery',tidal:'tidal',sharp:'sharp',tracker:'tracker'});
const normalize=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');

export function classKeyOf(dragonClass){
 const raw=String(dragonClass||'').toLowerCase().trim();
 if(CLASS_KEYS[raw])return raw;
 const found=Object.entries(CLASS_KEYS).find(([,key])=>normalize(key)===normalize(dragonClass));
 return found?found[1]:null;
}

const fragment=(id,name,icon,dragonClass,speciesExclusive,hiddenTrait,ability,description)=>({
 id,name,icon,dragonClass,speciesExclusive,hiddenTrait,ability,description
});

export const SOUL_FRAGMENTS=Object.freeze({
 stormheart:fragment('stormheart','Stormheart Fragment','⚡','strike',null,{name:'Stormblood',description:'+3% attack and +2% speed',bonuses:{attack:0.03,speed:0.02}},{name:'Thunder Soul',type:'storm',power:190,accuracy:100,description:'A storm-charged soul strike that echoes across the sky.'},'A charged fragment left by a Strike-class dragon.'),
 emberheart:fragment('emberheart','Emberheart Fragment','🔥','stoker',null,{name:'Emberblooded',description:'+3% attack and +1% defense',bonuses:{attack:0.03,defense:0.01}},{name:'Inferno Soul',type:'ember',power:190,accuracy:95,description:'A burning soul strike that scorches the target.'},'A warm fragment left by a Stoker-class dragon.'),
 stoneheart:fragment('stoneheart','Stoneheart Fragment','🪨','boulder',null,{name:'Stoneskinned',description:'+4% defense',bonuses:{defense:0.04}},{name:'Titan Soul',type:'stone',power:185,accuracy:95,description:'A crushing soul strike that shakes the ground.'},'A heavy fragment left by a Boulder-class dragon.'),
 voidheart:fragment('voidheart','Voidheart Fragment','🌑','mystery',null,{name:'Voidtouched',description:'+3% speed and +2% defense',bonuses:{speed:0.03,defense:0.02}},{name:'Phantom Soul',type:'shadow',power:190,accuracy:100,description:'A silent soul strike that slips past armor.'},'A cold fragment left by a Mystery-class dragon.'),
 tideheart:fragment('tideheart','Tideheart Fragment','🌊','tidal',null,{name:'Tideborn',description:'+3% defense and +2% speed',bonuses:{defense:0.03,speed:0.02}},{name:'Abyss Soul',type:'tide',power:190,accuracy:95,description:'A deep-sea soul strike that pulls the target under.'},'A salt-worn fragment left by a Tidal-class dragon.'),
 steelheart:fragment('steelheart','Steelheart Fragment','⚔️','sharp',null,{name:'Steelquilled',description:'+3% attack and +2% speed',bonuses:{attack:0.03,speed:0.02}},{name:'Blade Soul',type:'metal',power:195,accuracy:95,description:'A razor-sharp soul strike that cuts through scales.'},'A bright fragment left by a Sharp-class dragon.'),
 verdantheart:fragment('verdantheart','Verdantheart Fragment','🌿','tracker',null,{name:'Wildrooted',description:'+3% attack and +2% defense',bonuses:{attack:0.03,defense:0.02}},{name:'Wild Soul',type:'bloom',power:185,accuracy:100,description:'A living soul strike that drains strength from the target.'},'A living fragment left by a Tracker-class dragon.'),
 furysoul:fragment('furysoul','Fury Soul Fragment','🌌','strike','Night Fury',{name:'Nightborn',description:'+5% speed and +3% attack',bonuses:{speed:0.05,attack:0.03}},{name:'Soul Plasma',type:'storm',power:230,accuracy:100,description:'A rare Fury ability that channels violet lightning from the soul.'},'A rare species-exclusive fragment. Only a Night Fury can inherit it.'),
 crimsonheart:fragment('crimsonheart','Crimson Soul Fragment','🔴','strike','Red Fury',{name:'Crimsonborn',description:'+8% attack',bonuses:{attack:0.08}},{name:'Crimson Soulfire',type:'ember',power:250,accuracy:100,description:'A devastating crimson soul ability. Only a Red Fury can inherit it.'},'A legendary species-exclusive fragment. Only a Red Fury can inherit it.'),
 alphaheart:fragment('alphaheart','Alpha Soul Fragment','👑','strike','Alpha Dragon',{name:'Alphaborn',description:'+6% attack and +6% defense',bonuses:{attack:0.06,defense:0.06}},{name:'Alpha Soul Roar',type:'storm',power:260,accuracy:100,description:'A commanding soul roar. Only an Alpha Dragon can inherit it.'},'An apex species-exclusive fragment. Only an Alpha Dragon can inherit it.')
});
export const SOUL_FRAGMENT_IDS=Object.freeze(Object.keys(SOUL_FRAGMENTS));
const CLASS_FRAGMENT_IDS=Object.freeze(SOUL_FRAGMENT_IDS.filter(id=>!SOUL_FRAGMENTS[id].speciesExclusive));
export const CLASS_FRAGMENT_COUNT=CLASS_FRAGMENT_IDS.length;
export const SOUL_ANCIENT_FRAGMENTS=3;
export const SOUL_SECRET_FRAGMENTS=3;

export function findSoulFragment(query){
 const key=normalize(query);
 if(!key)return null;
 if(Object.hasOwn(SOUL_FRAGMENTS,key))return SOUL_FRAGMENTS[key];
 return Object.values(SOUL_FRAGMENTS).find(item=>normalize(item.name)===key)||Object.values(SOUL_FRAGMENTS).find(item=>normalize(item.name).includes(key)||normalize(item.id).includes(key))||null;
}

export function ensureSoulFragments(p){
 if(!p||typeof p!=='object')return {fragments:{},codex:[],evolutionUnlocked:false};
 if(!p.soulFragments||typeof p.soulFragments!=='object'||Array.isArray(p.soulFragments))p.soulFragments={};
 for(const key of Object.keys(p.soulFragments)){
  const count=Math.floor(Number(p.soulFragments[key])||0);
  if(!Object.hasOwn(SOUL_FRAGMENTS,key)||count<=0)delete p.soulFragments[key];
  else p.soulFragments[key]=count;
 }
 p.soulCodex=Array.isArray(p.soulCodex)?[...new Set(p.soulCodex.filter(id=>Object.hasOwn(SOUL_FRAGMENTS,id)))]:[];
 if(CLASS_FRAGMENT_IDS.every(id=>p.soulCodex.includes(id)))p.soulEvolutionUnlocked=true;
 else if(typeof p.soulEvolutionUnlocked!=='boolean')p.soulEvolutionUnlocked=false;
 return {fragments:p.soulFragments,codex:p.soulCodex,evolutionUnlocked:p.soulEvolutionUnlocked};
}

export function fragmentCount(p,id){
 return Math.max(0,Math.floor(Number(p?.soulFragments?.[id])||0));
}

export function ensureSoul(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 const source=dragon.soul&&typeof dragon.soul==='object'&&!Array.isArray(dragon.soul)?dragon.soul:{};
 const bound=[...new Set((Array.isArray(source.fragments)?source.fragments:[]).filter(id=>Object.hasOwn(SOUL_FRAGMENTS,id)))];
 dragon.soul={
  fragments:bound,
  traits:[...new Set((Array.isArray(source.traits)?source.traits:[]).filter(name=>typeof name==='string'))],
  ability:source.ability&&typeof source.ability==='object'?{...source.ability}:null,
  ancient:Boolean(source.ancient),
  secret:Boolean(source.secret)
 };
 return dragon.soul;
}

// A fragment is chosen from the fallen dragon: species-exclusive shards are rare drops.
function pickFragmentFor(target,random){
 const species=target?.species;
 const exclusive=Object.values(SOUL_FRAGMENTS).find(item=>item.speciesExclusive&&normalize(item.speciesExclusive)===normalize(species));
 if(exclusive&&random(100)<20)return exclusive;
 const classKey=classKeyOf(target?.dragonClass);
 if(!classKey)return exclusive||null;
 const byClass=Object.values(SOUL_FRAGMENTS).find(item=>!item.speciesExclusive&&item.dragonClass===classKey);
 return byClass||null;
}

function awardFragmentToPlayer(p,fragment,source,counts){
 const state=ensureSoulFragments(p);
 const before=fragmentCount(p,fragment.id);
 state.fragments[fragment.id]=before+1;
 let unlockedSecret=false;
 if(!state.codex.includes(fragment.id)){
  state.codex.push(fragment.id);
  if(CLASS_FRAGMENT_IDS.every(id=>state.codex.includes(id))&&!p.soulEvolutionUnlocked){p.soulEvolutionUnlocked=true;unlockedSecret=true;}
 }
 return {fragment,id:fragment.id,name:fragment.name,icon:fragment.icon,source,first:before===0,count:state.fragments[fragment.id],unlockedSecret};
}

// Award a fragment on a legendary victory, a legendary faint or a level-100 milestone.
export function awardSoulFragment(p,target,{source='battle',chance=100,milestone=false,random=randomInt,luckBonus=0}={}){
 if(!p||typeof p!=='object'||!target||typeof target!=='object')return null;
 if(milestone){
  if((Number(target.level)||0)<100||target.soulMilestoneClaimed)return null;
  target.soulMilestoneClaimed=true;
 }else{
  const roll=random(100);
  if(roll>=Math.max(0,Math.min(100,Number(chance)||0))+Math.round(Math.max(0,Number(luckBonus)||0)*100))return null;
 }
 const fragment=pickFragmentFor(target,random);
 if(!fragment)return null;
 return awardFragmentToPlayer(p,fragment,source);
}

// Riders can trade a collected fragment into the bank when a dragon no longer needs it.
export function addSoulFragment(p,query,quantity=1){
 const fragment=findSoulFragment(query);
 if(!fragment)return {error:'Unknown Soul Fragment.'};
 const amount=Math.floor(Number(quantity)||0);
 if(!Number.isSafeInteger(amount)||amount<1)return {error:'Choose a positive quantity.'};
 const state=ensureSoulFragments(p);
 const before=fragmentCount(p,fragment.id);
 state.fragments[fragment.id]=before+amount;
 if(!state.codex.includes(fragment.id))state.codex.push(fragment.id);
 if(CLASS_FRAGMENT_IDS.every(id=>state.codex.includes(id))&&!p.soulEvolutionUnlocked)p.soulEvolutionUnlocked=true;
 return {ok:true,fragment,count:state.fragments[fragment.id],first:before===0};
}

export function soulEligibility(dragon,fragment){
 if(!dragon||typeof dragon!=='object')return 'Dragon not found.';
 if(!fragment)return 'Unknown Soul Fragment.';
 if(fragment.speciesExclusive&&normalize(dragon.species)!==normalize(fragment.speciesExclusive))return fragment.name+' is species-exclusive. Only '+fragment.speciesExclusive+' can inherit it.';
 return null;
}

export function inheritSoulFragment(p,dragon,query){
 if(!p||typeof p!=='object')return {error:'Register as a rider first.'};
 const fragment=findSoulFragment(query);
 if(!fragment)return {error:'Unknown Soul Fragment. Check your fragments with the soul command.'};
 const problem=soulEligibility(dragon,fragment);
 if(problem)return {error:problem};
 ensureSoulFragments(p);
 if(fragmentCount(p,fragment.id)<=0)return {error:'You do not own '+fragment.name+'.'};
 const soul=ensureSoul(dragon);
 if(soul.fragments.includes(fragment.id))return {error:dragon.species+' already inherited '+fragment.name+'.'};
 p.soulFragments[fragment.id]-=1;
 if(p.soulFragments[fragment.id]<=0)delete p.soulFragments[fragment.id];
 soul.fragments.push(fragment.id);
 if(!soul.traits.includes(fragment.hiddenTrait.name))soul.traits.push(fragment.hiddenTrait.name);
 soul.ability={...fragment.ability,fragmentId:fragment.id,fragmentName:fragment.name};
 let ancientAwakened=false;
 if(!soul.ancient&&soul.fragments.length>=SOUL_ANCIENT_FRAGMENTS){soul.ancient=true;ancientAwakened=true;}
 return {ok:true,fragment,trait:fragment.hiddenTrait,ability:soul.ability,ancientAwakened,bound:soul.fragments.length,soul:soulLine(dragon)};
}

export function soulAbility(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 return dragon.soul?.ability&&typeof dragon.soul.ability==='object'?dragon.soul.ability:null;
}

export function soulMoveBonus(dragon,moveType){
 const ability=soulAbility(dragon);
 if(!ability)return 0;
 return String(ability.type)===String(moveType)?0.12:0;
}

export function soulStatBonuses(dragon){
 if(!dragon||typeof dragon!=='object'||dragon.soul===undefined)return {};
 const soul=ensureSoul(dragon),totals={attack:0,defense:0,speed:0};
 for(const id of soul.fragments){
  const fragment=SOUL_FRAGMENTS[id];
  if(!fragment)continue;
  for(const stat of ['attack','defense','speed'])totals[stat]+=Number(fragment.hiddenTrait.bonuses?.[stat])||0;
 }
 if(soul.ancient)for(const stat of ['attack','defense','speed'])totals[stat]+=0.08;
 if(soul.secret)for(const stat of ['attack','defense','speed'])totals[stat]+=0.12;
 for(const stat of ['attack','defense','speed'])totals[stat]=Math.round(totals[stat]*1000)/1000;
 return totals;
}

export function soulSecretReady(p,dragon){
 ensureSoulFragments(p);
 const soul=ensureSoul(dragon);
 if(!p.soulEvolutionUnlocked)return 'Collect all '+CLASS_FRAGMENT_COUNT+' class Soul Fragments to unlock secret evolution.';
 if(soul.fragments.length<SOUL_SECRET_FRAGMENTS)return 'Bind at least '+SOUL_SECRET_FRAGMENTS+' Soul Fragments to this dragon first.';
 if(soul.secret)return dragon.species+' already reached its secret evolution.';
 return null;
}

export function evolveSoulDragon(p,dragon){
 const problem=soulSecretReady(p,dragon);
 if(problem)return {error:problem};
 ensureSoul(dragon).secret=true;
 dragon.soulTitle='Soulforged '+dragon.species;
 return {ok:true,title:dragon.soulTitle,soul:soulLine(dragon)};
}

export function soulLine(dragon){
 if(!dragon||typeof dragon!=='object')return '';
 const soul=ensureSoul(dragon);
 if(!soul.fragments.length&&!soul.ability)return '🌟 Soul: no fragments bound';
 const parts=[];
 if(soul.traits.length)parts.push('Traits: '+soul.traits.join(', '));
 if(soul.ability)parts.push('Ability: '+soul.ability.name+' (PWR '+soul.ability.power+')');
 if(soul.ancient)parts.push('Ancient awakened');
 if(soul.secret)parts.push('Soulforged evolution');
 return '🌟 Soul: '+soul.fragments.length+' fragment'+(soul.fragments.length===1?'':'s')+' bound  •  '+parts.join('  •  ');
}

export function soulCollectionLines(p){
 const state=ensureSoulFragments(p);
 const lines=[];
 for(const id of SOUL_FRAGMENT_IDS){
  const fragment=SOUL_FRAGMENTS[id],count=fragmentCount(p,id);
  if(count<=0)continue;
  const exclusive=fragment.speciesExclusive?'  •  '+fragment.speciesExclusive+' only':'';
  lines.push('┃ '+fragment.icon+' '+fragment.name+' ×'+count+exclusive);
 }
 return lines;
}
