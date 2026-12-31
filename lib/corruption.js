// Dragon Corruption: dangerous regions and bosses expose dragons to corruption.
// Corrupted dragons gain unusual abilities and mutations. Riders may purify, stabilize or embrace it.
import {randomInt} from 'node:crypto';
import {consumeItem,inventoryCount} from './items.js';

export const CORRUPTION_MAX=100;
export const CORRUPTION_THRESHOLD=50;
export const PURIFY_ITEM='purifyingdew';
export const STABILIZE_ITEM='voidcrystal';
export const CORRUPTION_MATERIAL_NAMES=Object.freeze({[PURIFY_ITEM]:'Purifying Dew',[STABILIZE_ITEM]:'Void Crystal'});
export const CORRUPTION_REGIONS=Object.freeze({volcano:8,ruins:8,ocean:3});
export const CORRUPTION_MUTATIONS=Object.freeze({
 voidscale:{id:'voidscale',name:'Voidscale',icon:'🟣',description:'+10% attack, -6% defense',bonuses:{attack:0.10,defense:-0.06},ability:{name:'Rift Rend',type:'shadow',power:190,accuracy:95,description:'A corrupted slash that tears a rift through the target.'}},
 ashwing:{id:'ashwing',name:'Ashwing',icon:'🌫️',description:'+8% speed, +4% attack',bonuses:{speed:0.08,attack:0.04},ability:{name:'Cinder Veil',type:'ember',power:185,accuracy:100,description:'A searing ash cloud that blinds and burns the target.'}},
 gloomhide:{id:'gloomhide',name:'Gloomhide',icon:'🌑',description:'+10% defense, +3% speed',bonuses:{defense:0.10,speed:0.03},ability:{name:'Gloom Ward',type:'shadow',power:175,accuracy:95,description:'A dark ward that turns incoming force back on the attacker.'}},
 riftheart:{id:'riftheart',name:'Riftheart',icon:'💜',description:'+8% attack and +8% defense',bonuses:{attack:0.08,defense:0.08},ability:{name:'Rift Pulse',type:'shadow',power:200,accuracy:90,description:'A pulsing rift that strikes with unstable power.'}}
});
export const CORRUPTION_MUTATION_IDS=Object.freeze(Object.keys(CORRUPTION_MUTATIONS));
const STAGES=Object.freeze(['clean','corrupted','stabilized','embraced','purified']);

export function ensureCorruption(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 const value=Math.max(0,Math.min(CORRUPTION_MAX,Math.floor(Number(dragon.corruption)||0)));
 dragon.corruption=value;
 if(!STAGES.includes(dragon.corruptionStage))dragon.corruptionStage=value>=CORRUPTION_THRESHOLD?'corrupted':'clean';
 if(dragon.corruptionMutation&&!Object.hasOwn(CORRUPTION_MUTATIONS,dragon.corruptionMutation))delete dragon.corruptionMutation;
 return {value,stage:dragon.corruptionStage,mutation:dragon.corruptionMutation||null,ability:dragon.corruptionAbility||null};
}

export function corruptionExposureForRegion(regionKey){
 return Number(CORRUPTION_REGIONS[regionKey])||0;
}

function applyMutation(dragon,random){
 const id=CORRUPTION_MUTATION_IDS[Math.max(0,Math.min(CORRUPTION_MUTATION_IDS.length-1,random(CORRUPTION_MUTATION_IDS.length)))]||CORRUPTION_MUTATION_IDS[0];
 const mutation=CORRUPTION_MUTATIONS[id];
 dragon.corruptionMutation=mutation.id;
 dragon.corruptionAbility={...mutation.ability,mutationId:mutation.id};
 return mutation;
}

export function exposeDragon(dragon,amount,{random=randomInt}={}){
 if(!dragon||typeof dragon!=='object')return null;
 const state=ensureCorruption(dragon);
 const gain=Math.max(0,Math.floor(Number(amount)||0));
 if(state.stage==='embraced'){
  dragon.corruption=CORRUPTION_MAX;
  return {ok:true,corrupted:false,stage:state.stage,value:dragon.corruption,mutation:null,ability:dragon.corruptionAbility||null,alreadyEmbraced:true};
 }
 dragon.corruption=Math.min(CORRUPTION_MAX,state.value+gain);
 if(dragon.corruption>=CORRUPTION_THRESHOLD&&(state.stage==='clean'||state.stage==='purified')){
  dragon.corruptionStage='corrupted';
  const mutation=applyMutation(dragon,random);
  return {ok:true,corrupted:true,stage:'corrupted',value:dragon.corruption,mutation,ability:dragon.corruptionAbility};
 }
 return {ok:true,corrupted:false,stage:dragon.corruptionStage,value:dragon.corruption,mutation:null,ability:dragon.corruptionAbility||null};
}

function corruptState(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 return ensureCorruption(dragon);
}

export function purifyDragon(p,dragon){
 const state=corruptState(dragon);
 if(!state)return {error:'Dragon not found.'};
 if(!['corrupted','stabilized','embraced'].includes(state.stage))return {error:dragon.species+' is not corrupted.'};
 if(!inventoryCount(p,PURIFY_ITEM))return {error:'Purifying needs 1 '+CORRUPTION_MATERIAL_NAMES[PURIFY_ITEM]+'.'};
 consumeItem(p,PURIFY_ITEM);
 dragon.corruption=0;
 dragon.corruptionStage='purified';
 delete dragon.corruptionMutation;
 delete dragon.corruptionAbility;
 return {ok:true,stage:'purified',value:0,mutation:null,ability:null,line:corruptionLine(dragon)};
}

export function stabilizeDragon(p,dragon){
 const state=corruptState(dragon);
 if(!state)return {error:'Dragon not found.'};
 if(!['corrupted','embraced'].includes(state.stage))return {error:dragon.species+' must be corrupted before it can be stabilized.'};
 if(!inventoryCount(p,STABILIZE_ITEM))return {error:'Stabilizing needs 1 '+CORRUPTION_MATERIAL_NAMES[STABILIZE_ITEM]+'.'};
 consumeItem(p,STABILIZE_ITEM);
 dragon.corruptionStage='stabilized';
 dragon.corruption=CORRUPTION_THRESHOLD;
 if(!dragon.corruptionMutation)applyMutation(dragon,()=>0);
 return {ok:true,stage:'stabilized',value:dragon.corruption,mutation:CORRUPTION_MUTATIONS[dragon.corruptionMutation]||null,ability:dragon.corruptionAbility||null,line:corruptionLine(dragon)};
}

export function embraceDragon(p,dragon){
 const state=corruptState(dragon);
 if(!state)return {error:'Dragon not found.'};
 if(state.stage==='embraced')return {error:dragon.species+' already embraces the corruption.'};
 if(state.stage!=='corrupted')return {error:dragon.species+' must be corrupted before it can embrace the power.'};
 dragon.corruptionStage='embraced';
 dragon.corruption=CORRUPTION_MAX;
 if(!dragon.corruptionMutation)applyMutation(dragon,()=>0);
 return {ok:true,stage:'embraced',value:CORRUPTION_MAX,mutation:CORRUPTION_MUTATIONS[dragon.corruptionMutation]||null,ability:dragon.corruptionAbility||null,line:corruptionLine(dragon)};
}

const STAGE_MODIFIERS=Object.freeze({
 corrupted:{attack:0.12,defense:-0.08,speed:0.04,backlashChance:0.08},
 embraced:{attack:0.20,defense:-0.10,speed:0.08,backlashChance:0.10},
 stabilized:{attack:0.08,defense:0.08,speed:0.08,backlashChance:0},
 purified:{attack:0,defense:0.05,speed:0,backlashChance:0},
 clean:{attack:0,defense:0,speed:0,backlashChance:0}
});

export function corruptionModifiers(dragon){
 if(!dragon||typeof dragon!=='object'||dragon.corruption===undefined&&dragon.corruptionStage===undefined)return {attack:0,defense:0,speed:0,backlashChance:0,ability:null,stage:'clean'};
 const stage=dragon.corruptionStage||'clean';
 const base={...(STAGE_MODIFIERS[stage]||STAGE_MODIFIERS.clean)};
 const totals={attack:base.attack||0,defense:base.defense||0,speed:base.speed||0};
 if(['corrupted','embraced','stabilized'].includes(stage)){
  const mutation=CORRUPTION_MUTATIONS[dragon.corruptionMutation];
  if(mutation)for(const stat of ['attack','defense','speed'])totals[stat]+=Number(mutation.bonuses?.[stat])||0;
 }
 for(const stat of ['attack','defense','speed'])totals[stat]=Math.round(totals[stat]*1000)/1000;
 return {...totals,backlashChance:base.backlashChance||0,ability:dragon.corruptionAbility||null,stage};
}

export function corruptionLine(dragon){
 if(!dragon||typeof dragon!=='object'||dragon.corruption===undefined&&dragon.corruptionStage===undefined)return '';
 const state=ensureCorruption(dragon);
 const modifier=corruptionModifiers(dragon);
 const mutation=state.mutation?CORRUPTION_MUTATIONS[state.mutation]:null;
 const labels={clean:'Clean',corrupted:'Corrupted',stabilized:'Stabilized',embraced:'Embraced',purified:'Purified'};
 const parts=[(labels[state.stage]||state.stage)+' '+state.value+'/'+CORRUPTION_MAX];
 if(mutation)parts.push(mutation.icon+' '+mutation.name+' ('+mutation.description+')');
 if(state.ability)parts.push('Ability: '+state.ability.name+' (PWR '+state.ability.power+')');
 if(modifier.backlashChance>0)parts.push(Math.round(modifier.backlashChance*100)+'% backlash');
 return '🟣 Corruption: '+parts.join('  •  ');
}
