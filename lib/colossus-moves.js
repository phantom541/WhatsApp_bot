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
const SPECIES_TO_ID=new Map(COLOSSI.map(beast=>[String(beast.name).trim().toLowerCase(),beast.id]));
export function colossusIdOf(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 const direct=String(dragon.colossusId||'').toLowerCase();
 if(COLOSSUS_MOVES[direct])return direct;
 const id=String(dragon.id||'').toLowerCase();
 if(COLOSSUS_MOVES[id])return id;
 return SPECIES_TO_ID.get(String(dragon.species||dragon.name||'').trim().toLowerCase())||null;
}
export function isColossusEntity(dragon){
 return Boolean(colossusIdOf(dragon))&&(dragon?.isColossus===true||String(dragon?.rarity||'').toLowerCase()==='colossus'||String(dragon?.origin||'').toLowerCase()==='shangri-la frontier'||Boolean(dragon?.colossusId));
}
export function colossusMoves(dragon){
 const id=colossusIdOf(dragon),base=id&&COLOSSUS_MOVES[id];
 if(!base)return null;
 if(Array.isArray(dragon?.moves)&&dragon.moves.length===6&&dragon.moves.every(m=>base.some(x=>x.name===m.name)))return dragon.moves;
 return base;
}
