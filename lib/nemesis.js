// The Nemesis System: a rival dragon remembers battles against the rider.
// A dragon that beats the rider becomes a Nemesis, grows stronger and can be hunted for revenge.
import {randomInt,randomUUID} from 'node:crypto';

export const NEMESIS_SPAWN_CHANCE=15;
export const NEMESIS_COOLDOWN_MS=5*60*1000;
export const NEMESIS_TRAITS=Object.freeze({
 vengeful:{id:'vengeful',name:'Vengeful',icon:'😡',description:'+8% attack',bonuses:{attack:0.08}},
 ironclad:{id:'ironclad',name:'Ironclad',icon:'🛡️',description:'+8% defense',bonuses:{defense:0.08}},
 swift:{id:'swift',name:'Swift',icon:'⚡',description:'+8% speed',bonuses:{speed:0.08}},
 relentless:{id:'relentless',name:'Relentless',icon:'🌀',description:'+5% attack and +5% speed',bonuses:{attack:0.05,speed:0.05}},
 venomous:{id:'venomous',name:'Venomous',icon:'☠️',description:'+10% attack',bonuses:{attack:0.10}},
 ancient:{id:'ancient',name:'Ancient',icon:'🏺',description:'+5% attack, defense and speed',bonuses:{attack:0.05,defense:0.05,speed:0.05}}
});
export const NEMESIS_TRAIT_IDS=Object.freeze(Object.keys(NEMESIS_TRAITS));
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const stat=(value,fallback,min=1,max=1e7)=>{const n=Number(value);return Number.isFinite(n)&&n>0?clamp(Math.floor(n),min,max):fallback;};

export function ensureNemesis(p){
 if(!p||typeof p!=='object')return null;
 const source=p.nemesis;
 if(!source||typeof source!=='object'||Array.isArray(source)||typeof source.species!=='string'||!source.species.trim()){delete p.nemesis;return null;}
 const n=p.nemesis;
 n.id=typeof n.id==='string'&&n.id?n.id:'nemesis-'+randomUUID();
 n.level=clamp(Math.floor(Number(n.level)||5),1,100);
 n.maxHp=stat(n.maxHp,100,1,1e7);
 n.hp=clamp(Math.floor(Number(n.hp)||n.maxHp),0,n.maxHp);
 n.attack=stat(n.attack,10);
 n.defense=stat(n.defense,8);
 n.speed=stat(n.speed,10);
 n.victories=Math.max(0,Math.floor(Number(n.victories)||0));
 n.defeats=Math.max(0,Math.floor(Number(n.defeats)||0));
 n.encounters=Math.max(1,Math.floor(Number(n.encounters)||1));
 n.traits=[...new Set((Array.isArray(n.traits)?n.traits:[]).filter(id=>Object.hasOwn(NEMESIS_TRAITS,id)))];
 n.dragonClass=typeof n.dragonClass==='string'&&n.dragonClass?n.dragonClass:'Strike';
 n.combatType=typeof n.combatType==='string'&&n.combatType?n.combatType:'storm';
 return n;
}

function addTrait(n,random){
 const pool=NEMESIS_TRAIT_IDS.filter(id=>!n.traits.includes(id));
 if(!pool.length)return null;
 const id=pool[Math.max(0,Math.min(pool.length-1,random(pool.length)))]||pool[0];
 n.traits.push(id);
 return NEMESIS_TRAITS[id];
}

function strengthen(n,random){
 n.level=clamp(n.level+1,1,100);
 n.maxHp=Math.min(1000000,Math.round(n.maxHp*1.12));
 n.hp=n.maxHp;
 n.attack=Math.min(1000000,Math.round(n.attack*1.10));
 n.defense=Math.min(1000000,Math.round(n.defense*1.08));
 n.speed=Math.min(1000000,Math.round(n.speed*1.06));
 n.lastActionAt=Date.now();
 return addTrait(n,random);
}

function buildNemesis(enemy,{victories=0,defeats=0,random=randomInt}={}){
 const n={
  id:'nemesis-'+randomUUID(),species:String(enemy.species||'Rival Dragon'),dragonClass:String(enemy.dragonClass||'Strike'),
  combatType:String(enemy.combatType||'storm'),level:clamp(Math.floor(Number(enemy.level)||5),1,100),
  maxHp:stat(enemy.maxHp??enemy.hp,100),hp:stat(enemy.maxHp??enemy.hp,100),
  attack:stat(enemy.attack,10),defense:stat(enemy.defense,8),speed:stat(enemy.speed,10),
  victories,defeats,encounters:Math.max(1,Math.floor(Number(enemy.encounters)||1)),traits:[],
  region:typeof enemy.region==='string'?enemy.region:null,createdAt:Date.now(),lastActionAt:Date.now(),
  grudge:victories>0?'Sworn to defeat you':'Survived your victory'
 };
 addTrait(n,random);
 return n;
}

export function nemesisStatMultipliers(p){
 const n=ensureNemesis(p);
 const totals={attack:1,defense:1,speed:1};
 if(!n)return totals;
 for(const id of n.traits){
  const trait=NEMESIS_TRAITS[id];
  if(!trait)continue;
  for(const key of ['attack','defense','speed'])totals[key]+=Number(trait.bonuses?.[key])||0;
 }
 for(const key of ['attack','defense','speed'])totals[key]=Math.round(totals[key]*1000)/1000;
 return totals;
}

export function nemesisCombatStats(p){
 const n=ensureNemesis(p);
 if(!n)return null;
 const multipliers=nemesisStatMultipliers(p);
 return {...n,maxHp:Math.round(n.maxHp*multipliers.defense),hp:Math.round(n.maxHp*multipliers.defense),attack:Math.round(n.attack*multipliers.attack),defense:Math.round(n.defense*multipliers.defense),speed:Math.round(n.speed*multipliers.speed)};
}

// The wild dragon that defeats the rider becomes (or strengthens) the rider's Nemesis.
export function recordEncounterLoss(p,enemy,{random=randomInt}={}){
 if(!p||typeof p!=='object'||!enemy||typeof enemy!=='object')return null;
 const existing=ensureNemesis(p);
 if(existing){
  existing.victories+=1;
  existing.encounters+=1;
  const trait=strengthen(existing,random);
  existing.grudge='Sworn to defeat you';
  return {updated:true,created:false,nemesis:existing,newTrait:trait};
 }
 const nemesis=buildNemesis(enemy,{victories:1,defeats:0,random});
 p.nemesis=nemesis;
 return {updated:false,created:true,nemesis,newTrait:NEMESIS_TRAITS[nemesis.traits[0]]||null};
}

// A defeated wild dragon can survive and return later as a Nemesis.
export function recordEncounterWin(p,enemy,{random=randomInt,chance=NEMESIS_SPAWN_CHANCE}={}){
 if(!p||typeof p!=='object'||!enemy||typeof enemy!=='object')return null;
 if(ensureNemesis(p))return null;
 if(enemy.isNemesis||enemy.nemesisId)return null;
 if((Number(enemy.level)||0)<5)return null;
 if(random(100)>=chance)return null;
 const nemesis=buildNemesis(enemy,{victories:0,defeats:1,random});
 p.nemesis=nemesis;
 return {created:true,nemesis,newTrait:NEMESIS_TRAITS[nemesis.traits[0]]||null};
}

export function startNemesisEncounter(p,now=Date.now()){
 if(!p||typeof p!=='object')return {error:'Register as a rider first.'};
 const n=ensureNemesis(p);
 if(!n)return {error:'You have no Nemesis yet. Lose a wild battle or let a strong dragon escape.'};
 if(p.activeEncounter)return {error:'Finish your current encounter first.'};
 if((Number(p.lastNemesisAt)||0)>0&&now-Number(p.lastNemesisAt)<NEMESIS_COOLDOWN_MS){
  return {error:'Your Nemesis is in hiding. Try again in '+Math.ceil((NEMESIS_COOLDOWN_MS-(now-Number(p.lastNemesisAt)))/1000)+'s.'};
 }
 const stats=nemesisCombatStats(p);
 const encounter={
  id:'nemesis-'+randomUUID(),species:n.species,dragonClass:n.dragonClass,combatType:n.combatType,
  emoji:'💢',level:stats.level,hp:stats.hp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
  rarity:'Nemesis',region:n.region||'berk',isNemesis:true,nemesisId:n.id,createdAt:now
 };
 p.activeEncounter=encounter;
 p.lastNemesisAt=now;
 n.encounters+=1;
 n.lastActionAt=now;
 return {ok:true,encounter,nemesis:n,moves:[]};
}

export function resolveNemesisWin(p,{random=randomInt}={}){
 if(!p||typeof p!=='object')return null;
 const n=ensureNemesis(p);
 if(!n)return null;
 const encounter=p.activeEncounter;
 if(encounter?.nemesisId===n.id){p.activeEncounter=null;}
 n.defeats+=1;
 n.encounters+=1;
 n.lastActionAt=Date.now();
 const coins=150*n.level;
 if(n.defeats>=2||random(100)<45){
  delete p.nemesis;
  return {outcome:'vanquished',vanquished:true,coins,species:n.species,defeats:n.defeats,traits:[...n.traits],line:'☠️ Your Nemesis '+n.species+' is finally vanquished!'};
 }
 const trait=strengthen(n,random);
 n.runaway=true;
 return {outcome:'escaped',vanquished:false,coins,species:n.species,defeats:n.defeats,newTrait:trait,line:'🌫️ '+n.species+' escaped and grew stronger!'};
}

export function nemesisLine(p){
 const n=ensureNemesis(p);
 if(!n)return '💢 Nemesis: none yet';
 const traits=n.traits.map(id=>NEMESIS_TRAITS[id]).filter(Boolean).map(t=>t.icon+' '+t.name).join(', ')||'None';
 return '💢 Nemesis: '+n.species+' Lv '+n.level+'  •  Victories vs you: '+n.victories+'  •  Defeats by you: '+n.defeats+(traits?'  •  Traits: '+traits:'');
}

export function nemesisTraitLine(nemesis){
 const traits=(nemesis?.traits||[]).map(id=>NEMESIS_TRAITS[id]).filter(Boolean);
 return traits.length?traits.map(t=>t.icon+' '+t.name+' ('+t.description+')').join('  •  '):'No traits yet';
}
