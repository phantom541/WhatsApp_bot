import {dragonLevelStats} from './explorer-stats.js';
import {mythicalInfo} from './mythicals.js';
export const TYPE_ADVANTAGES={storm:['tide','metal'],ember:['bloom','frost'],tide:['ember','stone'],stone:['storm','venom'],bloom:['tide','stone'],venom:['bloom','shadow'],frost:['storm','venom'],shadow:['frost','metal'],metal:['shadow','ember']};
export const TYPES=Object.keys(TYPE_ADVANTAGES);
export const ROLES={
 apex:{label:'Apex Predator',hp:2.4,atk:2.35,def:2.25,spd:2.5},
 mythical:{label:'Mythical',hp:2.35,atk:2.1,def:1.95,spd:2.0},
 colossus:{label:'HP Sponge',hp:2.35,atk:0.48,def:0.68,spd:0.4},
 bastion:{label:'Fortress',hp:1.48,atk:0.46,def:2.25,spd:0.34},
 glass:{label:'Glass Cannon',hp:0.64,atk:2.05,def:0.54,spd:1.15},
 sprinter:{label:'Speedster',hp:0.65,atk:1.48,def:0.57,spd:2.5},
 artillery:{label:'Heavy Hitter',hp:0.89,atk:2.16,def:0.65,spd:0.53},
 trickster:{label:'Disruptor',hp:0.95,atk:0.91,def:0.84,spd:1.7},
 balanced:{label:'All-Rounder',hp:1,atk:1,def:1,spd:1}
};
const base={strike:'storm',stoker:'ember',boulder:'stone',mystery:'shadow',tidal:'tide',sharp:'metal',tracker:'bloom'};
// Night Fury is the fastest dragon and keeps strong defense.
const NIGHT_FURY_MODIFIERS=Object.freeze({...ROLES.sprinter,hp:0.85,atk:1.65,def:1.35,spd:3.2});
const special={'Red Fury':['apex','storm'],'Night Fury':['sprinter','shadow'],'Light Fury':['sprinter','frost'],'Skrill':['glass','storm'],'Gronckle':['bastion','stone'],'Thunderdrum':['colossus','tide'],'Deadly Nadder':['glass','venom'],'Monstrous Nightmare':['artillery','ember'],'Hideous Zippleback':['trickster','venom'],'Razorwhip':['sprinter','metal'],'Speed Stinger':['sprinter','venom'],'Snow Wraith':['glass','frost'],'Toothless':['apex','storm'],'Stormfly':['balanced','venom'],'Cloudjumper':['sprinter','storm'],'Hookfang':['artillery','ember'],'Meatlug':['bastion','stone'],'Barf and Belch':['trickster','venom'],'Fishlegs':['balanced','stone'],'Windshear':['sprinter','metal'],'Dagur’s Skrill':['glass','storm'],'Alpha Dragon':['apex','storm']};
export function speciesHash(name){let n=2166136261;for(const ch of String(name||'Dragon')){n^=ch.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
export function dragonProfile(species,dragonClass){
 const myth=mythicalInfo(species);
 if(myth)return {role:'mythical',type:base[myth.dragonClass]||'shadow',modifiers:ROLES.mythical,label:ROLES.mythical.label,passive:myth.passive};
 const hash=speciesHash(species),role=Object.keys(ROLES).filter(x=>x!=='apex'&&x!=='mythical')[hash%7],type=(hash>>>5)%4===0?TYPES[(hash>>>8)%9]:base[String(dragonClass||'').toLowerCase()]||'shadow';
 const [r,t]=special[species]||[role,type];
 if(species==='Night Fury')return {role:r,type:t,modifiers:NIGHT_FURY_MODIFIERS,label:ROLES[r].label};
 return {role:r,type:t,modifiers:ROLES[r],label:ROLES[r].label};
}
export function matchup(a,d){
 if(a===d)return {multiplier:0.85,label:'resisted'};
 if(TYPE_ADVANTAGES[a]?.includes(d))return {multiplier:1.5,label:'super effective'};
 if(TYPE_ADVANTAGES[d]?.includes(a))return {multiplier:0.65,label:'not very effective'};
 return {multiplier:1,label:'neutral'};
}
export function mythicalBaselineStats(level=100,tier=5){
 const lv=Math.max(5,Math.min(100,Math.floor(Number(level)||5))),scale=1+0.09*(Math.max(1,Math.min(5,Number(tier)||1))-1),m=ROLES.mythical;
 const base={maxHp:Math.max(18,Math.round((38+lv*7)*m.hp*scale)),attack:Math.max(2,Math.round((5+lv*1.65)*m.atk*scale)),defense:Math.max(1,Math.round((4+lv*1.18)*m.def*scale)),speed:Math.max(1,Math.round((5+lv*1.24)*m.spd*scale))};
 return {maxHp:Math.round(Math.max(base.maxHp*2.6,320+lv*26)),attack:Math.round(Math.max(base.attack*2.05,80+lv*3.1)),defense:Math.round(Math.max(base.defense*1.9,55+lv*2.4)),speed:Math.round(Math.max(base.speed*1.6,60+lv*2.7))};
}
export function combatStats(species,dragonClass,level=5,tier=1){
 const guildScale=species==='Aetherion Omega'?1.5:(species==='Voidark'||species==='Voltharion'?1.35:null);
 if(guildScale){
  const base=mythicalBaselineStats(level,5);
  return {maxHp:Math.round(base.maxHp*guildScale),attack:Math.round(base.attack*guildScale),defense:Math.round(base.defense*guildScale),speed:Math.round(base.speed*guildScale),armor:0,firepower:0,shotLimit:0,venom:0,jawStrength:0,stealth:0,explorerRatings:{},explorerEstimated:true};
 }
 const p=dragonProfile(species,dragonClass),lv=Math.max(5,Math.min(100,Math.floor(Number(level)||5))),scale=1+0.09*(Math.max(1,Math.min(5,Number(tier)||1))-1);
 const explorer=dragonLevelStats(species,dragonClass,lv);
 const result={maxHp:Math.max(18,Math.round((38+lv*7)*p.modifiers.hp*scale)),attack:Math.max(2,Math.round((5+lv*1.65)*p.modifiers.atk*scale)),defense:Math.max(1,Math.round((4+lv*1.18)*p.modifiers.def*scale)),speed:Math.max(1,Math.round((5+lv*1.24)*p.modifiers.spd*scale)),
 armor:explorer.armor,firepower:explorer.firepower,shotLimit:explorer.shotLimit,venom:explorer.venom,jawStrength:explorer.jawStrength,stealth:explorer.stealth,explorerRatings:explorer.ratings,explorerEstimated:explorer.estimated};
 const myth=mythicalInfo(species);
 if(myth){
  const m=myth.passive.statModifiers||{};
  const hp=Math.round(Math.max(result.maxHp*2.6,320+lv*26)*(m.hp||1));
  const atk=Math.round(Math.max(result.attack*2.05,80+lv*3.1)*(m.atk||1));
  const def=Math.round(Math.max(result.defense*1.9,55+lv*2.4)*(m.def||1));
  const spd=Math.round(Math.max(result.speed*1.6,60+lv*2.7)*(m.spd||1));
  return {...result,maxHp:hp,attack:atk,defense:def,speed:spd};
 }
 if(species==='Red Fury')return {...result,maxHp:Math.max(550,result.maxHp),attack:Math.max(135,result.attack),defense:Math.max(105,result.defense),speed:Math.max(155,result.speed)};
 if(species==='Alpha Dragon')return {...result,maxHp:Math.max(1350,result.maxHp),attack:Math.max(360,result.attack),defense:Math.max(285,result.defense),speed:Math.max(330,result.speed)};
 return result;
}
