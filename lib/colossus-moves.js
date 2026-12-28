// Twelve distinct, selectable techniques for each of the seven implemented Colossi.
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
const POWERS=[34,40,45,50,55,60,65,70,75,80,90,105];
const ACCURACIES=[100,98,95,93,90,88,85,82,80,78,75,70];
export const COLOSSUS_MOVES=Object.freeze(Object.fromEntries(Object.entries(NAMES).map(([id,names])=>[id,Object.freeze(names.map((name,i)=>Object.freeze({name,power:POWERS[i],accuracy:ACCURACIES[i],type:TYPES[id]})))])));
export function colossusMoves(dragon){const id=dragon?.colossusId||dragon?.id;return COLOSSUS_MOVES[id]||null;}
