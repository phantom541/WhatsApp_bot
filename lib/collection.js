import {combatStats,dragonProfile} from './dragon-combat-profile.js';
export const PARTY_LIMIT=6;
export function ensureCollection(p) {
 if (!Array.isArray(p.dragons)) p.dragons=[];
 for(const d of p.dragons){
  if(d.species==='Red Fury'){
   const stats=combatStats('Red Fury','strike',d.level,d.powerTier||5);
   const oldMax=d.maxHp||stats.maxHp;
   const ratio=Math.max(0,Math.min(1,(d.hp??oldMax)/oldMax));
   d.maxHp=Math.max(oldMax,stats.maxHp);
   d.hp=Math.round(d.maxHp*ratio);
   d.attack=Math.max(d.attack||0,stats.attack);
   d.defense=Math.max(d.defense||0,stats.defense);
   d.speed=Math.max(d.speed||0,stats.speed);
   d.role='apex';d.combatType='storm';
  }
 }
 if (!Array.isArray(p.party)) p.party=p.dragons.slice(0,PARTY_LIMIT).map(d=>d.id);
 if (!Array.isArray(p.den)) p.den=p.dragons.filter(d=>!p.party.includes(d.id)).map(d=>d.id);
}
export function addDragon(p,d,choice='auto') {
 ensureCollection(p);
 p.dragons.push(d);
 const destination=choice==='den'||p.party.length>=PARTY_LIMIT?'den':'party';
 p[destination].push(d.id);
 return destination;
}
export function setBattleLead(p) {
 ensureCollection(p);
 const id=p.party[0];
 const lead=p.dragons.find(d=>d.id===id);
 if(!lead||!(Number(lead.hp)>0)){delete p.activeDragonId;return null;}
 p.activeDragonId=lead.id;
 return lead;
}
export function activeDragon(p) {
 ensureCollection(p);
 const selected=p.dragons.find(d=>d.id===p.activeDragonId&&p.party.includes(d.id));
 if(selected)return Number(selected.hp)>0?selected:null;
 const fallback=p.dragons.find(d=>p.party.includes(d.id)&&Number(d.hp)>0);
 if(fallback)p.activeDragonId=fallback.id;
 else delete p.activeDragonId;
 return fallback;
}
export function hasHealthyPartyMember(p) {
 ensureCollection(p);
 return p.dragons.some(d=>p.party.includes(d.id)&&Number(d.hp)>0);
}
