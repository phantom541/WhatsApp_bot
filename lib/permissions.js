import {readDatabase} from './database.js';
import {roleOf,roleRank} from './roles.js';
import {phoneDigits} from './identity.js';
export async function isRegionSelector(sock,message,sender,phone){
 const digits=phoneDigits(phone);
 if(!sock||!message||!sender||!digits)return false;
 const db=await readDatabase();
 const player=db.players?.[sender];
 if(!player)return false;
 const recorded=phoneDigits(player.phoneNumber);
 if(!recorded||recorded!==digits)return false;
 return roleRank(roleOf(db,phone))>=1;
}
