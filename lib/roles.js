import {phoneDigits} from './identity.js';

const creators=()=>String(process.env.BOT_OWNER_NUMBERS||'').split(',').map(phoneDigits).filter(Boolean);

export function roleOf(db,phone){
 const number=phoneDigits(phone||'');
 if(number&&creators().includes(number))return 'creator';
 if(number&&db.botOfficers?.includes(number))return 'officer';
 if(number&&db.botOwners?.includes(number))return 'owner';
 if(number&&db.botMods?.includes(number))return 'mod';
 return 'player';
}

// Officers sit above players for staff access, but below Mods for cooldown exemptions.
// Their authority to manage Mods and Owners is handled explicitly in staff commands.
export function roleRank(role){return {player:0,officer:1,mod:2,owner:3,creator:4}[role]||0;}
export function canManage(actor,target){
 if(actor==='creator')return target!=='creator';
 if(actor==='officer')return ['mod','owner'].includes(target);
 return roleRank(actor)>roleRank(target);
}
export function ensureRoles(db){
 if(!Array.isArray(db.botMods))db.botMods=[];
 if(!Array.isArray(db.botOwners))db.botOwners=[];
 if(!Array.isArray(db.botOfficers))db.botOfficers=[];
}
