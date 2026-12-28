// Four distinct, selectable techniques for each of the seven implemented Colossi.
// Move power and accuracy are deliberately varied. Death the Wolf is the seventh beast.
const NAMES={
  "lycagon": [
    "Moonshadow Rend",
    "Nightslayer Fang",
    "Umbral Pursuit",
    "Black Moon Howl",
  ],
  "wethermon": [
    "Tombguard Slash",
    "Gravekeeper Stance",
    "Samurai's Verdict",
    "Ancient Blade",
  ],
  "ctarnidd": [
    "Abyssal Current",
    "Drowned Grasp",
    "Deepsea Crush",
    "Tidal Labyrinth",
  ],
  "siegwurm": [
    "Skyfire Lance",
    "Thunderwing",
    "Stormscale Dive",
    "Lightning Talon",
  ],
  "goldhuneenay": [
    "Endless Hunger",
    "Golden Rampart",
    "Buried Avalanche",
    "Inexhaustible Crush",
  ],
  "death": ["Twin Sickle Slash","Hunter’s Step","Red-Eyed Stare","Whistling Dread"],
  "orchestra": [
    "Doom Overture",
    "Echoing Dirge",
    "Discordant Pulse",
    "Spectral Chorus",
  ]
};
const TYPES={lycagon:'shadow',wethermon:'metal',ctarnidd:'tide',siegwurm:'storm',goldhuneenay:'stone',orchestra:'shadow',death:'shadow'};
const POWERS=[58,74,91,114];
const ACCURACIES=[100,95,90,85];
export const COLOSSUS_MOVES=Object.freeze(Object.fromEntries(Object.entries(NAMES).map(([id,names])=>[id,Object.freeze(names.map((name,i)=>Object.freeze({name,power:POWERS[i],accuracy:ACCURACIES[i],type:TYPES[id]})))])));
export function colossusMoves(dragon){const id=dragon?.colossusId||dragon?.id;return COLOSSUS_MOVES[id]||null;}
