// 40 original elemental move types, 10 Mythical move types, and the shared Normal type.
// `combat` maps each element onto the nine battle affinities used by the combat engine.
import {speciesHash} from './dragon-combat-profile.js';

export const MOVE_TYPES=Object.freeze({
 fire:{label:'Fire',icon:'🔥',combat:'ember',line:'Scorches the target with roaring flame.'},
 water:{label:'Water',icon:'💧',combat:'tide',line:'Crashes into the target with surging water.'},
 ice:{label:'Ice',icon:'🧊',combat:'frost',line:'Freezes the foe with biting ice.'},
 electric:{label:'Electric',icon:'⚡',combat:'storm',line:'Zaps the foe with crackling current.'},
 earth:{label:'Earth',icon:'🪨',combat:'stone',line:'Crushes the foe with heavy living earth.'},
 wind:{label:'Wind',icon:'🌪️',combat:'storm',line:'Cuts through the foe with a howling gust.'},
 poison:{label:'Poison',icon:'☠️',combat:'venom',line:'Poisoning the target with a toxic strike.'},
 shadow:{label:'Shadow',icon:'🌑',combat:'shadow',line:'Strikes from the dark with shadow force.'},
 light:{label:'Light',icon:'✨',combat:'metal',line:'Burns the foe with a blinding beam of light.'},
 metal:{label:'Metal',icon:'⚔️',combat:'metal',line:'Slices the foe with razor-edged metal.'},
 nature:{label:'Nature',icon:'🌿',combat:'bloom',line:'Lashes the foe with snapping thorned vines.'},
 dragon:{label:'Dragon',icon:'🐉',combat:'storm',line:'Unleashes ancient draconic fury.'},
 psychic:{label:'Psychic',icon:'🔮',combat:'shadow',line:'Hits the foe with twisting mental force.'},
 ghost:{label:'Ghost',icon:'👻',combat:'shadow',line:'Chills the foe with a haunting strike.'},
 fighting:{label:'Fighting',icon:'🥊',combat:'metal',line:'Hits hard with trained fighting power.'},
 lava:{label:'Lava',icon:'🌋',combat:'ember',line:'Splashes molten lava across the target.'},
 storm:{label:'Storm',icon:'🌩️',combat:'storm',line:'Calls down a roaring storm.'},
 cosmic:{label:'Cosmic',icon:'🌌',combat:'shadow',line:'Blasts the foe with starry cosmic power.'},
 crystal:{label:'Crystal',icon:'💎',combat:'frost',line:'Fires sharp crystalline shards.'},
 void:{label:'Void',icon:'🕳️',combat:'shadow',line:'Swallows the foe in empty void.'},
 rock:{label:'Rock',icon:'🪨',combat:'stone',line:'Drops heavy rock onto the target.'},
 sand:{label:'Sand',icon:'🏜️',combat:'stone',line:'Scours the foe with a grinding sandstorm.'},
 snow:{label:'Snow',icon:'🌨️',combat:'frost',line:'Buries the target in freezing snow.'},
 sound:{label:'Sound',icon:'🔊',combat:'storm',line:'Shatters the foe with a booming soundwave.'},
 blood:{label:'Blood',icon:'🩸',combat:'venom',line:'Drains the target with crimson force.'},
 toxic:{label:'Toxic',icon:'🧪',combat:'venom',line:'Corrodes the target with toxic sludge.'},
 fairy:{label:'Fairy',icon:'🧚',combat:'bloom',line:'Hits with a burst of sparkling fairy magic.'},
 ground:{label:'Ground',icon:'🌍',combat:'stone',line:'Shakes the ground beneath the target.'},
 flying:{label:'Flying',icon:'🪶',combat:'storm',line:'Strikes from above with a diving blow.'},
 dark:{label:'Dark',icon:'🌒',combat:'shadow',line:'Hits from the dark with cruel intent.'},
 magma:{label:'Magma',icon:'🌋',combat:'ember',line:'Blasts the foe with molten rock.'},
 ocean:{label:'Ocean',icon:'🌊',combat:'tide',line:'Crushes the target with deep ocean force.'},
 thunder:{label:'Thunder',icon:'⚡',combat:'storm',line:'Strikes with a deafening thunderbolt.'},
 frost:{label:'Frost',icon:'❄️',combat:'frost',line:'Coats the target in killing frost.'},
 venom:{label:'Venom',icon:'☠️',combat:'venom',line:'Bites deep with burning venom.'},
 spirit:{label:'Spirit',icon:'👻',combat:'shadow',line:'Attacks with raw spirit energy.'},
 chaos:{label:'Chaos',icon:'🌀',combat:'shadow',line:'Unleashes wild uncontrolled chaos.'},
 order:{label:'Order',icon:'⚖️',combat:'metal',line:'Strikes with perfect measured force.'},
 time:{label:'Time',icon:'⏳',combat:'shadow',line:'Warps time around the target.'},
 space:{label:'Space',icon:'🌠',combat:'storm',line:'Rips space open around the foe.'},
 temporal:{label:'Temporal',icon:'⏳',combat:'shadow',line:'Warps time to strike the target.'},
 gravity:{label:'Gravity',icon:'🕳️',combat:'stone',line:'Crushes the foe under crushing gravity.'},
 dimensional:{label:'Dimensional',icon:'🌌',combat:'storm',line:'Rends space with a dimensional fracture.'},
 reality:{label:'Reality',icon:'🌠',combat:'shadow',line:'Rewrites the rules of the battlefield.'},
 entropy:{label:'Entropy',icon:'☄️',combat:'venom',line:'Decays the target energy into ruin.'},
 origin:{label:'Origin',icon:'🌱',combat:'bloom',line:'Strikes with the ancient power of creation.'},
 fate:{label:'Fate',icon:'🎴',combat:'storm',line:'Turns the threads of fate against the foe.'},
 arcane:{label:'Arcane',icon:'🔮',combat:'shadow',line:'Burns the target with forbidden magic.'},
 null:{label:'Null',icon:'⚫',combat:'metal',line:'Erases the target power with void-null force.'},
 astral:{label:'Astral',icon:'✨',combat:'storm',line:'Strikes with radiant stellar energy.'},
 normal:{label:'Normal',icon:'⭐',combat:'normal',line:'A plain physical technique used by every dragon.'}
});

export const ELEMENT_TYPES=Object.freeze(Object.keys(MOVE_TYPES).filter(key=>key!=='normal'));
export const TYPE_MOVE_LISTS=Object.freeze({
 strike:['electric','wind','storm','thunder','sound','flying'],
 stoker:['fire','lava','magma','poison','earth','rock'],
 boulder:['earth','rock','ground','metal','crystal','sand'],
 mystery:['shadow','psychic','ghost','spirit','void','cosmic','dark','chaos','time','space'],
 tidal:['water','ocean','ice','snow','frost','wind'],
 sharp:['metal','crystal','fighting','blood','toxic','venom','dragon','light','order'],
 tracker:['nature','fairy','dark','ground','sand','wind','rock']
});

// Each dragon uses ONE elemental type, chosen from the list for its class.
// Different species in the same class can receive different elements.
export function elementForSpecies(species,dragonClass){
 const key=String(dragonClass||'').toLowerCase();
 const list=TYPE_MOVE_LISTS[key]||TYPE_MOVE_LISTS.mystery;
 return list[speciesHash(String(species||'Dragon')+'|element')%list.length];
}
export function elementMeta(key){return MOVE_TYPES[String(key||'').toLowerCase()]||null;}

// Six attack names per elemental type.
export const TYPE_ATTACK_NAMES=Object.freeze({
 fire:['Inferno Fang','Blaze Wing','Ember Lance','Flare Rush','Scorch Bite','Cinder Storm'],
 water:['Aqua Jet','Tidal Fang','Riptide Crash','Wave Slash','Brine Burst','Torrent Whip'],
 ice:['Ice Shard','Frozen Fang','Glacier Slam','Frostbite Rush','Hail Spear','Polar Crush'],
 electric:['Volt Bite','Spark Lance','Thunder Fang','Static Rush','Arc Bolt','Shock Wave'],
 earth:['Earth Slam','Quake Stomp','Dust Kick','Terra Burst','Clay Crush','Fissure Fang'],
 wind:['Gale Slash','Air Cutter','Zephyr Wing','Slicing Gust','Cyclone Kick','Tempest Peck'],
 poison:['Venom Fang','Toxic Sting','Acid Spray','Poison Claw','Blight Bite','Miasma Cloud'],
 shadow:['Shadow Claw','Night Slash','Umbral Fang','Dark Pulse','Shade Strike','Eclipse Bite'],
 light:['Light Beam','Radiant Wing','Solar Flare','Dawn Slash','Holy Ray','Lumen Burst'],
 metal:['Iron Fang','Steel Slash','Metal Burst','Chrome Wing','Razor Talon','Alloy Crash'],
 nature:['Vine Whip','Thorn Fang','Root Slam','Leaf Blade','Bloom Burst','Briar Lash'],
 dragon:['Dragon Claw','Drake Fang','Wyrm Slash','Scale Crash','Ancient Roar','Drake Rush'],
 psychic:['Mind Ray','Psychic Push','Psy Beam','Brain Blast','Mind Slam','Thought Fang'],
 ghost:['Ghost Touch','Spirit Claw','Haunt Fang','Phantom Wail','Grave Chill','Spectral Slash'],
 fighting:['Power Kick','Battle Punch','Brave Slam','Combat Fang','Iron Fist','War Cry Rush'],
 lava:['Lava Fang','Molten Slam','Magma Burst','Cinder Wave','Eruption Kick','Pyroclast Crash'],
 storm:['Storm Slash','Tempest Fang','Lightning Wing','Squall Crash','Galestrike','Thunderbreak'],
 cosmic:['Star Fang','Nova Burst','Comet Crash','Astral Ray','Galaxy Slash','Meteor Dive'],
 crystal:['Crystal Fang','Prism Slash','Shard Burst','Diamond Edge','Gem Crash','Refract Beam'],
 void:['Void Fang','Null Slash','Abyss Crush','Empty Gaze','Rift Bite','Oblivion Pulse'],
 rock:['Rock Toss','Boulder Slam','Stone Fang','Pebble Barrage','Crag Crash','Meteor Rock'],
 sand:['Sand Slash','Dune Crush','Dust Storm','Grit Fang','Desert Fang','Sand Tomb'],
 snow:['Snowball Toss','Blizzard Wing','Snow Fang','Whiteout Slam','Flurry Bite','Powder Crash'],
 sound:['Sonic Boom','Echo Fang','Sound Wave','Screech Slash','Booming Roar','Resonance Kick'],
 blood:['Blood Fang','Crimson Slash','Sanguine Bite','Red Rush','Bloodwhip','Scarlet Drain'],
 toxic:['Toxic Fang','Sludge Slam','Venom Spray','Poison Burst','Acid Crush','Toxin Needle'],
 fairy:['Fairy Dust','Pixie Wing','Fae Slash','Charm Beam','Moonlight Kiss','Sprinkle Burst'],
 ground:['Ground Slam','Mud Shot','Quake Kick','Sand Kick','Tremor Bite','Trench Fang'],
 flying:['Wing Slash','Sky Dive','Air Slam','Feather Fang','Talon Crash','Dive Bomb'],
 dark:['Dark Fang','Shadow Bite','Night Claw','Dusk Slash','Gloom Crash','Umbra Beam'],
 magma:['Magma Fang','Molten Claw','Lava Wing','Ashburst','Caldera Slam','Magma Rush'],
 ocean:['Ocean Fang','Wave Crush','Deep Bite','Coral Slash','Sea Slam','Abyss Surge'],
 thunder:['Thunder Fang','Bolt Crash','Storm Kick','Spark Rush','Thunderbolt','Volt Slam'],
 frost:['Frost Fang','Freeze Claw','Cold Snap','Icy Wing','Frostbite Slash','Rime Crash'],
 venom:['Venom Bite','Toxic Fang','Snake Strike','Acid Lash','Poison Fang','Venom Burst'],
 spirit:['Spirit Fang','Soul Slash','Ghost Flame','Spirit Rush','Soul Bite','Haunt Burst'],
 chaos:['Chaos Fang','Wild Slash','Rift Crash','Discord Bite','Madness Wing','Chaos Burst'],
 order:['Order Slash','Law Fang','Balance Kick','Judgment Slash','Unity Ray','Order Crash'],
 time:['Time Slash','Chrono Fang','Clock Kick','Age Bite','Temporal Ray','Era Crash'],
 space:['Space Slash','Comet Fang','Warp Bite','Star Kick','Galaxy Ray','Dimension Crash']
});

// Normal-type moves are shared by every dragon, whatever its class or element.
export const NORMAL_ATTACK_NAMES=Object.freeze(['Tackle','Quick Bite','Body Slam','Tail Swipe','Headbutt','Swift Kick','Takedown','Wild Rush','Scratch','Pounce','Shoulder Charge','Rolling Slam']);
export const NORMAL_STATUS_NAMES=Object.freeze(['Focus Up','Brace','Battle Cry','Recover','Sharpen','Guard Stance','Deep Breath','Steady Aim']);
export const STATUS_SUFFIXES=Object.freeze(['Focus','Guard','Aura','Roar','Veil','Pulse']);
export const STATUS_EFFECTS=Object.freeze([
 {kind:'buff',stat:'attack',turns:3},
 {kind:'buff',stat:'defense',turns:3},
 {kind:'guard'},
 {kind:'buff',stat:'speed',turns:3},
 {kind:'focus',turns:3},
 {kind:'heal',percent:20}
]);
