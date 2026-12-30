import {phoneDigits} from './identity.js';
export const PRIMARY_CREATOR_NUMBER='26778838817';
export const creators=()=>[...new Set([PRIMARY_CREATOR_NUMBER, ...String(process.env.BOT_OWNER_NUMBERS||'').split(',').map(phoneDigits).filter(Boolean)])];
export function roleOf(db,phone){
 const number=phoneDigits(phone||'');
 if(!number)return 'player';
 if(creators().includes(number))return 'creator';
 if(db.botOwners?.includes(number))return 'owner';
 if(db.botOfficers?.includes(number))return 'officer';
 if(db.botMods?.includes(number))return 'mod';
 return 'player';
}
// Strict top-down ranks preserving existing thresholds: Mod/Officer >=1, Owner >=2, Creator >=3.
export function roleRank(role){return {player:0,mod:1,officer:1.5,owner:2,creator:3}[role]||0;}
export function canManage(actor,target){return roleRank(actor)>roleRank(target);}
export function ensureRoles(db){
 if(!Array.isArray(db.botMods))db.botMods=[];
 if(!Array.isArray(db.botOwners))db.botOwners=[];
 if(!Array.isArray(db.botOfficers))db.botOfficers=[];
}
