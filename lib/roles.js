import {phoneDigits} from './identity.js';
const creators=()=>[...new Set(['26778838817', ...String(process.env.BOT_OWNER_NUMBERS||'').split(',').map(phoneDigits).filter(Boolean)])];
export function roleOf(db,phone){
 const number=phoneDigits(phone||'');
 if(number&&creators().includes(number))return 'creator';
 if(number&&db.botOfficers?.includes(number))return 'officer';
 if(number&&db.botOwners?.includes(number))return 'owner';
 if(number&&db.botMods?.includes(number))return 'mod';
 return 'player';
}
// Numeric ranks preserve existing permission thresholds: Mod tools >=1, Owner tools >=2, Creator tools >=3.
export function roleRank(role){return {player:0,officer:1,mod:1,owner:2,creator:3}[role]||0;}
export function canManage(actor,target){
 if(actor==='creator')return target!=='creator';
 if(actor==='officer')return ['player','mod','owner'].includes(target);
 if(actor==='owner')return ['player','officer','mod'].includes(target);
 if(actor==='mod')return ['player','officer'].includes(target);
 return false;
}
export function ensureRoles(db){
 if(!Array.isArray(db.botMods))db.botMods=[];
 if(!Array.isArray(db.botOwners))db.botOwners=[];
 if(!Array.isArray(db.botOfficers))db.botOfficers=[];
}
