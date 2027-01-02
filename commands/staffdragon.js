import {updateDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';
import {targetPlayer,logStaff,targetFromMessage} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {dragonSpeciesInfo} from '../lib/dragons.js';
import {addDragon} from '../lib/collection.js';
import {normalizeEyes} from '../lib/sea-eyes.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {speciesMoves,equipRandomMythicalMoves,equipTopMythicalMoves} from '../lib/moves.js';
import {recordMythicalAcquisition} from '../lib/mythicals.js';
import {combatStats} from '../lib/dragon-combat-profile.js';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {randomInt} from 'node:crypto';
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=randomInt(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;};
export default {name:'staffdragon',aliases:['staffcreature'],description:'Owner or creator grant a dragon or Colossus at a chosen level',async execute({phone,reply,args,prefix,message,sock}){
 const resolved=targetFromMessage(message,args),target=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1),kind=(rest[0]||'dragon').toLowerCase(),level=Number(rest[1]),species=rest.slice(2,-1).join(' ')||rest.slice(2).join(' '),destination=(rest.at(-1)||'party').toLowerCase();
 if(!target||!['dragon','beast','colossus'].includes(kind)||!Number.isInteger(level)||level<1||level>100||!species||!['party','den'].includes(destination))return reply('Usage: '+prefix+'staffcreature @player dragon|beast LEVEL <species name> party|den\nOr reply to a player with the same command without @player.');
 const r=await updateDatabase(db=>{
  if(roleRank(roleOf(db,phone))<2)return 'Bot owner or creator required.';
  const recipient=targetPlayer(db,target);if(!recipient)return 'Player not found.';
  let d;
  if(kind==='beast'||kind==='colossus'){
   const index=COLOSSI.findIndex(b=>b.id===species.toLowerCase()||b.name.toLowerCase()===species.toLowerCase());
   if(index<0)return 'Unknown Colossal Beast. Use '+prefix+'colossus list.';
   d=createColossus(index);d.level=100;d.hp=d.maxHp;d.moves=colossusMoves(d).map(move=>({...move}));
  }else{
   const metadata=dragonSpeciesInfo(species);if(!metadata)return 'Unknown dragon species. Check '+prefix+'species.';
   if(metadata.mythical&&roleOf(db,phone)!=='creator')return '⛔ Only the Creator can manually spawn or give Mythical dragons.';
   const isMythical=Boolean(metadata.mythical),grantedLevel=isMythical?100:level;
   const info={species:metadata.species,level:grantedLevel,maxHp:1,hp:1,attack:1,defense:1,speed:1,rarity:'Rare'};
   d=createCapturedDragon(info);if(!d)return 'Could not create that dragon.';
   const stats=combatStats(d.species,d.dragonClass,grantedLevel,d.powerTier);Object.assign(d,{level:grantedLevel,xp:0,maxHp:stats.maxHp,hp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed});
   d.moves=shuffle(speciesMoves(d)).slice(0,4);d.isStarter=false;d.tradable=true;
   if(d.mythical){equipTopMythicalMoves(d);recordMythicalAcquisition(d,'staff-spawn',phone);}
  }
  const location=addDragon(recipient.player,d,destination);if(d.isColossus)normalizeEyes(recipient.player);logStaff(db,phone,kind==='dragon'&&d.mythical?'spawnmythical':'staffcreature',kind+' '+d.species+' Lv'+d.level+' to '+target+' '+location);return {species:d.species,level:d.level,location,mythical:Boolean(d.mythical),target:recipient.jid};
 });if(r.error)return reply(r.error);const text='✨ Granted *'+r.species+' Lv '+r.level+'* to @'+r.target.split('@')[0]+' in the player’s '+r.location+'.\n'+(r.mythical?'🌟 Top four unique-type techniques equipped.':'🎲 Four techniques assigned at random.');if(sock?.sendMessage&&message?.key?.remoteJid)return sock.sendMessage(message.key.remoteJid,{text,mentions:[r.target]},{quoted:message});return reply(text);
}};
