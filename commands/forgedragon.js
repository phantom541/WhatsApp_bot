import {updateDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {createStarter} from '../lib/dragons.js';
import {addDragon} from '../lib/collection.js';
export default {name:'forgedragon',description:'Creator give custom dragon',async execute({phone,reply,args,prefix,message}){
 const resolved=targetFromMessage(message,args),target=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),level=Number(rest[0]),kind=(rest[1]||'').toLowerCase();
 const tiers=['common','uncommon','rare','epic','legendary'];
 const d=createStarter(rest.slice(2).join(' '));
 if(!target||!Number.isInteger(level)||level<1||level>100||!tiers.includes(kind)||!d)return reply('Usage: '+prefix+'forgedragon @player 50 legendary night-fury');
 const r=await updateDatabase(db=>{
 if(!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator only.';
 const entry=targetPlayer(db,target);if(!entry)return 'Player not found.';
 d.isStarter=false;d.tradable=true;d.level=level;d.rarity=kind[0].toUpperCase()+kind.slice(1);
 const tier=tiers.indexOf(kind);
 d.maxHp+=level*8+tier*12;d.hp=d.maxHp;d.attack+=level*2+tier*2;d.defense+=Math.floor(level/2)+tier;
 const location=addDragon(entry.player,d);logStaff(db,phone,'forgedragon',d.species);
 return 'Created '+d.rarity+' '+d.species+' level '+level+' in '+location+'.';
 });return reply(r);
}};
