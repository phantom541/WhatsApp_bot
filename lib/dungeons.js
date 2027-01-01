// Fifteen dungeon gates, each containing 15 floors and a unique monster progression.
export const DUNGEONS=Object.freeze({
 blue:{name:'Blue Dungeon',color:'blue',image:'blue/blue.png',description:'The frozen abyss hides ancient sea powers.',scry:'The water is still. Something beneath it is not.'},
 orange:{name:'Orange Dungeon',color:'orange',image:'orange/black.png',description:'A volcanic labyrinth where heat grows with every floor.',scry:'The embers whisper of riches. They never mention the price.'},
 red:{name:'Red Dungeon',color:'red',image:'red/red.png',description:'A crimson battlefield ruled by relentless predators.',scry:'A heartbeat echoes from the other side. It is not yours.'},
 purple:{name:'Purple Dungeon',color:'purple',image:'purple/orange.png',description:'A shifting realm of illusions, poison, and strange magic.',scry:'Your reflection enters the gate a moment before you do.'},
 black:{name:'Black Dungeon',color:'black',image:'black/purple-black.png',description:'The abyss tests courage and endurance.',scry:'No light escapes this doorway. Yet something inside sees you.'},
 'purple-black':{name:'Purple-Black Dungeon',color:'purple-black',image:'purple-black/purple.png',description:'A rift where reality fractures beneath cosmic power.',scry:'Two shadows wait beyond the threshold. Only one follows your steps.'},
 green:{name:'Verdant Dungeon',color:'green',image:'blue/blue.png',description:'A living maze of ancient roots and savage nature.',scry:'The forest breathes. Its roots are moving toward you.'},
 silver:{name:'Silver Dungeon',color:'silver',image:'orange/black.png',description:'A forgotten fortress sealed in spectral frost.',scry:'A bell rings from a tower buried beneath ice.'},
 gold:{name:'Golden Dungeon',color:'gold',image:'red/red.png',description:'A radiant ruin guarded by relic-born creatures.',scry:'The treasure shines. The guardians have already noticed.'},
 teal:{name:'Tidal Dungeon',color:'teal',image:'purple/orange.png',description:'A deep-ocean gate filled with crushing pressure and storm magic.',scry:'The tide pulls inward, toward something enormous.'},
 crimson:{name:'Crimson-Black Dungeon',color:'crimson',image:'black/purple-black.png',description:'A brutal endgame rift where bloodfire and shadow merge.',scry:'A red star burns behind the gate. It is getting closer.'},
 white:{name:'White Dungeon',color:'white',image:'purple-black/purple.png',description:'A luminous frost realm filled with sacred guardians.',scry:'A white flame burns without warmth.'},
 azure:{name:'Azure Dungeon',color:'azure',image:'blue/blue.png',description:'A storm realm where lightning hunts every intruder.',scry:'Thunder rolls inside a cloudless gate.'},
 bronze:{name:'Bronze Dungeon',color:'bronze',image:'orange/black.png',description:'A ruined arena defended by ancient armored monsters.',scry:'A bronze bell sounds from an empty battlefield.'},
 rose:{name:'Rose Dungeon',color:'rose',image:'red/red.png',description:'A cursed garden where beauty conceals deadly thorns.',scry:'A rose blooms at the gate, then turns toward you.'}
});
export function dungeonKey(value){
 const key=String(value||'').trim().toLowerCase().replace(/[\s_]+/g,'-');
 return Object.hasOwn(DUNGEONS,key)?key:null;
}
export const REGION_DUNGEONS=Object.freeze({
 berk:['orange','bronze'],
 forest:['green','rose'],
 volcano:['red','crimson'],
 ocean:['teal','white'],
 storm:['azure','silver'],
 ruins:['purple','gold'],
 sanctuary:['black','purple-black']
});
export const DUNGEON_REGIONS=Object.freeze(Object.fromEntries(Object.entries(REGION_DUNGEONS).flatMap(([region,keys])=>keys.map(key=>[key,region])).concat([['blue',null]])));
export const DUNGEONS_BY_REGION=REGION_DUNGEONS;
export const REGION_DUNGEON_ASSIGNMENTS=REGION_DUNGEONS;
export const DUNGEON_REGION_ASSIGNMENTS=DUNGEON_REGIONS;
export const REGIONAL_DUNGEONS=REGION_DUNGEONS;
export function regionDungeons(region){const key=String(region||'').toLowerCase();return REGION_DUNGEONS[key]||[];}
export function dungeonsForRegion(region){return regionDungeons(region);}
export function dungeonRegion(dungeon){const key=dungeonKey(dungeon)||String(dungeon||'').toLowerCase();return Object.hasOwn(DUNGEON_REGIONS,key)?DUNGEON_REGIONS[key]:null;}
export function regionOfDungeon(dungeon){return dungeonRegion(dungeon);}
export function isRegionalDungeon(dungeon){return dungeonRegion(dungeon)!==null;}
export function isBlueDungeon(dungeon){const key=dungeonKey(dungeon)||String(dungeon||'').toLowerCase();return key==='blue';}

export function dungeonCaption(key,prefix='!'){
 const d=DUNGEONS[key];
 if(!d)return null;
 return '🌀 *'+d.name+' Gate*\n'+d.description+'\n\n🔮 *Scrying:* _'+d.scry+'_\n\n🚪 Enter: *'+prefix+'dungeon enter '+key+'*\n🔍 Inspect another gate: *'+prefix+'dungeon '+key+'*\n📜 All gates: *'+prefix+'dungeons*';
}
