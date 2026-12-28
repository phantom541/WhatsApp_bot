import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {dragonSpeciesInfo} from '../lib/dragons.js';
import {addDragon} from '../lib/collection.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {speciesMoves} from '../lib/moves.js';
import {combatStats} from '../lib/dragon-combat-profile.js';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {randomInt} from 'node:crypto';
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=randomInt(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;};
export default {name:'staffdragon',aliases:['staffcreature'],description:'Owner or creator grant a dragon or Colossus at a chosen level',async execute({phone,reply,args,prefix}){
 const target=phoneDigits(args[0]),kind=(args[1]||'dragon').toLowerCase(),level=Number(args[2]),species=args.slice(3,-1).join(' ')||args.slice(3).join(' '),destination=(args.at(-1)||'party').toLowerCase();
 if(target.length<8||!['dragon','beast','colossus'].includes(kind)||!Number.isInteger(level)||level<1||level>100||!species||!['party','den'].includes(destination))return reply('Usage: '+prefix+'staffcreature NUMBER dragon|beast LEVEL <species name> party|den\nExample: '+prefix+'staffcreature 267XXXXXXXX dragon 45 Night Fury party');
 const r=await updateDatabase(db=>{
  if(roleRank(roleOf(db,phone))<2)return 'Bot owner or creator required.';
  const recipient=targetPlayer(db,target);if(!recipient)return 'Player not found.';
  let d;
  if(kind==='beast'||kind==='colossus'){
   const index=COLOSSI.findIndex(b=>b.id===species.toLowerCase()||b.name.toLowerCase()===species.toLowerCase());
   if(index<0)return 'Unknown Colossal Beast. Use '+prefix+'colossus list.';
   d=createColossus(index);const ratio=level/100;d.level=level;d.maxHp=Math.max(1,Math.round(d.maxHp*ratio));d.hp=d.maxHp;d.attack=Math.max(1,Math.round(d.attack*ratio));d.defense=Math.max(1,Math.round(d.defense*ratio));d.speed=Math.max(1,Math.round(d.speed*ratio));d.moves=shuffle(colossusMoves(d)).slice(0,4);
  }else{
   const metadata=dragonSpeciesInfo(species);if(!metadata)return 'Unknown dragon species. Check '+prefix+'species.';
   const info={species:metadata.species,level,maxHp:1,hp:1,attack:1,defense:1,speed:1,rarity:'Rare'};
   d=createCapturedDragon(info);if(!d)return 'Could not create that dragon.';
   const stats=combatStats(d.species,d.dragonClass,level,d.powerTier);Object.assign(d,{level,xp:0,maxHp:stats.maxHp,hp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed});
   d.moves=shuffle(speciesMoves(d)).slice(0,4);d.isStarter=false;d.tradable=true;
  }
  const location=addDragon(recipient.player,d,destination);logStaff(db,phone,'staffcreature',kind+' '+d.species+' Lv'+level+' to '+target+' '+location);return {species:d.species,level,location};
 });return reply(r.error||'✨ Granted *'+r.species+' Lv '+r.level+'* to the player’s '+r.location+'.\n🎲 Four techniques assigned at random.');
}};
