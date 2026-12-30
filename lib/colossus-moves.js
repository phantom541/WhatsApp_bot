// Six selectable techniques for each implemented Colossus.
import {COLOSSI} from './colossi.js';
const NAMES={
  "lycagon": [
    "Moonshadow Rend",
    "Nightslayer Fang",
    "Umbral Pursuit",
    "Black Moon Howl",
    "Lunar Ambush",
    "Shadowstep Claw",
    "Eclipse Pounce",
    "Nightfall Rush",
    "Silent Hunt",
    "Crimson Moon",
    "Phantom Hunt",
    "Lycagon's Final Howl"
  ],
  "wethermon": [
    "Tombguard Slash",
    "Gravekeeper Stance",
    "Samurai's Verdict",
    "Ancient Blade",
    "Timeworn Guard",
    "Graveyard Sweep",
    "Spirit Sever",
    "Chrono Draw",
    "Tombstone Break",
    "Eternal Parry",
    "Warden's Judgment",
    "Wethermon's Last Stand"
  ],
  "ctarnidd": [
    "Abyssal Current",
    "Drowned Grasp",
    "Deepsea Crush",
    "Tidal Labyrinth",
    "Blackwater Surge",
    "Trench Pressure",
    "Leviathan Coil",
    "Abyssal Maw",
    "Sunken Spiral",
    "Ocean's Wrath",
    "Deep Rift",
    "Ctarnidd's Devouring Tide"
  ],
  "siegwurm": [
    "Skyfire Lance",
    "Thunderwing",
    "Stormscale Dive",
    "Lightning Talon",
    "Cloudpiercer",
    "Tempest Roar",
    "Cyclone Spear",
    "Heaven's Breaker",
    "Stormfront Crash",
    "Sky King's Descent",
    "Thunderhead",
    "Siegwurm's Worldstorm"
  ],
  "goldhuneenay": [
    "Endless Hunger",
    "Golden Rampart",
    "Buried Avalanche",
    "Inexhaustible Crush",
    "Gilded Maw",
    "Earthshaker",
    "Fortress Bloom",
    "Molten Gold",
    "Unending Feast",
    "Mountain's Wrath",
    "Titan's Hoard",
    "Goldhuneenay's Last Feast"
  ],
  "orchestra": [
    "Doom Overture",
    "Echoing Dirge",
    "Discordant Pulse",
    "Spectral Chorus",
    "Dreadful Crescendo",
    "Phantom Strings",
    "Ruinous Refrain",
    "Silent Interlude",
    "Chaos Symphony",
    "Final Movement",
    "World's Lament",
    "Orchestra of Extinction"
  ],
  "death": [
    "Twin Sickle Slash",
    "Hunter's Step",
    "Red-Eyed Stare",
    "Whistling Dread",
    "Wolf's Pursuit",
    "Bloodmoon Arc",
    "Silent Execution",
    "Feral Crescent",
    "Dreadful Pounce",
    "Night Hunt",
    "Crimson Howl",
    "Death's Final Hunt"
  ]
};
const TYPES={"lycagon":"shadow","wethermon":"metal","ctarnidd":"tide","siegwurm":"storm","goldhuneenay":"stone","orchestra":"shadow","death":"shadow"};
const POWERS=[220,260,300,360,420,500];
const ACCURACIES=[98,95,92,88,82,75];
export const COLOSSUS_MOVES=Object.freeze(Object.fromEntries(Object.entries(NAMES).map(([id,names])=>[id,Object.freeze(names.slice(-6).map((name,i)=>Object.freeze({name,power:POWERS[i],accuracy:ACCURACIES[i],type:TYPES[id],pp:[16,14,12,10,8,5][i],maxPP:[16,14,12,10,8,5][i]})))])));
const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const SPECIES_TO_ID=new Map(COLOSSI.map(beast=>[normalize(beast.name),beast.id]));
export function colossusIdOf(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 for(const value of [dragon.colossusId,dragon.id]){
  const key=normalize(value);
  if(COLOSSUS_MOVES[key])return key;
 }
 // Older grants may store a generic species label while retaining the actual
 // Colossus name in `name`; inspect every identity field instead of stopping
 // at the first truthy value.
 for(const value of [dragon.species,dragon.name,dragon.colossusName]){
  const key=normalize(value);
  if(!key)continue;
  const exact=SPECIES_TO_ID.get(key);
  if(exact)return exact;
  const partial=COLOSSI.find(beast=>{
   const canonical=normalize(beast.name);
   return key.length>=4&&(canonical.startsWith(key)||key.startsWith(canonical));
  });
  if(partial)return partial.id;
 }
 return null;
}
export function isColossusEntity(dragon){
 return Boolean(colossusIdOf(dragon));
}
export function colossusMoves(dragon){
 const id=colossusIdOf(dragon),base=id&&COLOSSUS_MOVES[id];
 if(!base)return null;
 const saved=Array.isArray(dragon?.moves)&&dragon.moves.length===base.length?dragon.moves:null;
 if(saved){
  const byName=new Map(base.map(move=>[move.name,move])),seen=new Set(),normalized=[];
  let valid=true;
  for(const entry of saved){
   const canonical=entry?.name&&byName.get(entry.name);
   if(!canonical||seen.has(canonical.name)){valid=false;break;}
   seen.add(canonical.name);
   const storedMaxPP=Number(entry.maxPP),storedPP=Number(entry.pp);
   const hasValidMaxPP=Number.isFinite(storedMaxPP)&&storedMaxPP>=1;
   const pp=hasValidMaxPP&&Number.isFinite(storedPP)
    ?Math.max(0,Math.min(canonical.maxPP,Math.floor(storedPP)))
    :canonical.maxPP;
   normalized.push({...canonical,pp,maxPP:canonical.maxPP});
  }
  if(valid){
   dragon.moves=normalized;
   return dragon.moves;
  }
  dragon.moves=base.map(move=>({...move}));
  return dragon.moves;
 }
 return base.map(move=>({...move}));
}
