import {randomInt} from 'node:crypto';
// Ancient Artifacts: permanent rider bonuses. A rider can equip up to three.
export const ARTIFACT_LIMIT=3;
export const ARTIFACTS=Object.freeze({
 dragonfang:{id:'dragonfang',name:'Dragon Fang',icon:'🦷',description:'+5% attack for all your dragons.',bonuses:{attack:0.05}},
 bulwark:{id:'bulwark',name:'Iron Bulwark',icon:'🛡️',description:'+6% defense for all your dragons.',bonuses:{defense:0.06}},
 zephyr:{id:'zephyr',name:'Zephyr Feather',icon:'🪶',description:'+6% speed for all your dragons.',bonuses:{speed:0.06}},
 furycore:{id:'furycore',name:'Fury Core',icon:'🔥',description:'+3% attack and +3% defense.',bonuses:{attack:0.03,defense:0.03}},
 wardstone:{id:'wardstone',name:'Wardstone',icon:'🪨',description:'+4% defense and +4% speed.',bonuses:{defense:0.04,speed:0.04}},
 skystrider:{id:'skystrider',name:'Skystrider Sigil',icon:'🌪️',description:'+3% attack and +3% speed.',bonuses:{attack:0.03,speed:0.03}}
});
export const ARTIFACT_IDS=Object.freeze(Object.keys(ARTIFACTS));
const STATS=['attack','defense','speed'];

export function ensureArtifacts(p){
 if(!p||typeof p!=='object')return {owned:[],equipped:[]};
 const source=p.artifacts&&typeof p.artifacts==='object'&&!Array.isArray(p.artifacts)?p.artifacts:{};
 const owned=[...new Set((Array.isArray(source.owned)?source.owned:[]).filter(id=>typeof id==='string'&&Object.hasOwn(ARTIFACTS,id)))];
 const equipped=[...new Set((Array.isArray(source.equipped)?source.equipped:[]).filter(id=>owned.includes(id)))].slice(0,ARTIFACT_LIMIT);
 p.artifacts={owned,equipped};
 return p.artifacts;
}

export function artifactBonuses(p){
 const {equipped}=ensureArtifacts(p),totals={attack:0,defense:0,speed:0};
 for(const id of equipped){
  const item=ARTIFACTS[id];
  if(!item)continue;
  for(const stat of STATS)totals[stat]+=Number(item.bonuses?.[stat])||0;
 }
 for(const stat of STATS)totals[stat]=Math.round(totals[stat]*1000)/1000;
 return totals;
}

export function findArtifact(query){
 const key=String(query||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 if(!key)return null;
 if(Object.hasOwn(ARTIFACTS,key))return ARTIFACTS[key];
 const compact=value=>String(value).toLowerCase().replace(/[^a-z0-9]/g,'');
 return Object.values(ARTIFACTS).find(item=>compact(item.name)===key)||Object.values(ARTIFACTS).find(item=>item.id.includes(key))||null;
}

export function equipArtifact(p,query){
 const state=ensureArtifacts(p),item=findArtifact(query);
 if(!item)return {error:'Unknown artifact.'};
 if(!state.owned.includes(item.id))return {error:'You do not own '+item.name+'.'};
 if(state.equipped.includes(item.id))return {error:item.name+' is already equipped.'};
 if(state.equipped.length>=ARTIFACT_LIMIT)return {error:'You can equip only '+ARTIFACT_LIMIT+' artifacts. Unequip one first.'};
 state.equipped.push(item.id);
 return {artifact:item,equipped:state.equipped.slice()};
}

export function unequipArtifact(p,query){
 const state=ensureArtifacts(p),item=findArtifact(query);
 if(!item)return {error:'Unknown artifact.'};
 if(!state.equipped.includes(item.id))return {error:item.name+' is not equipped.'};
 state.equipped=state.equipped.filter(id=>id!==item.id);
 return {artifact:item,equipped:state.equipped.slice()};
}

// Dungeon bosses and Colossi can drop an artifact the rider does not own yet.
export function grantRandomArtifact(p,{chance=100,random=randomInt}={}){
 const state=ensureArtifacts(p);
 if(random(100)>=chance)return null;
 const pool=ARTIFACT_IDS.filter(id=>!state.owned.includes(id));
 if(!pool.length)return null;
 const item=ARTIFACTS[pool[random(pool.length)]];
 state.owned.push(item.id);
 if(state.equipped.length<ARTIFACT_LIMIT)state.equipped.push(item.id);
 return {artifact:item,equipped:state.equipped.includes(item.id)};
}
