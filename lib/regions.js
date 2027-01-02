import {combatStats,dragonProfile} from './dragon-combat-profile.js';
import {randomInt} from 'node:crypto';
import {ALL_DRAGON_SPECIES,DRAGON_CLASSES} from './dragons.js';
import {speciesLore} from './species-lore.js';
import {MYTHICALS,MYTHICAL_WILD_ODDS,MYTHICAL_MIN_LEVEL,MYTHICAL_MAX_LEVEL,mythicalInfo} from './mythicals.js';
export const REGIONS={
 berk:{name:'Berk Cliffs',classes:['strike'],minLevel:17,maxLevel:28},
 forest:{name:'Whispering Forest',classes:['tracker'],minLevel:17,maxLevel:28},
 volcano:{name:'Volcanic Ridge',classes:['stoker'],minLevel:17,maxLevel:28},
 ocean:{name:'Tidal Depths',classes:['tidal'],minLevel:17,maxLevel:28},
 storm:{name:'Storm Peaks',classes:['sharp'],minLevel:17,maxLevel:28},
 ruins:{name:'Ancient Ruins',classes:['mystery'],minLevel:17,maxLevel:28},
 sanctuary:{name:'Hidden Sanctuary',classes:['boulder'],minLevel:17,maxLevel:28}
};
export const CLASS_REGIONS=Object.freeze({
 strike:'berk',tracker:'forest',stoker:'volcano',tidal:'ocean',sharp:'storm',mystery:'ruins',boulder:'sanctuary'
});
export const ALPHA_WILD_CHANCE=5;
export const speciesRegion=info=>!info||info.mythical||info.classes?.includes('alpha')?null:CLASS_REGIONS[info.dragonClass]||null;
export const RARITIES=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
export const RARITY_HINTS=Object.freeze({Common:'It looks calm.',Uncommon:'It looks alert.',Rare:'It looks strong.',Epic:'It looks dangerous.',Legendary:'It radiates power!',Mythic:'It looks like a living legend!'});
export function rarityHint(rarity){return RARITY_HINTS[rarity]||'It watches you closely.';}
const WEIGHTS=[55,26,12,6,1];
export function chooseRarity(boost=0){
 const weights=WEIGHTS.map((w,i)=>i===0?Math.max(5,w-boost):i===1?w+Math.floor(boost/2):i===2?w+Math.ceil(boost/3):i===3?w+Math.floor(boost/6):w+Math.floor(boost/10));
 const total=weights.reduce((a,b)=>a+b,0);let roll=randomInt(total);
 for(let i=0;i<weights.length;i++){roll-=weights[i];if(roll<0)return RARITIES[i];}
 return RARITIES[0];
}
export function rollHuntLevel(){
 const tierRoll=randomInt(100);
 if(tierRoll<10)return randomInt(25,31); // Rare: 10% chance, levels 25-30
 if(tierRoll<60)return randomInt(19,25); // Common: 50% chance, levels 19-24
 const lowLevel=randomInt(15,19); // Lowest tier: levels 15-18
 return randomInt(5)<2?randomInt(19,25):lowLevel; // 2 in 5 chance to pull up into common
}
export function generateWild(regionKey='berk',rareBoost=0,wildMode=false,roll=randomInt){
 const region=REGIONS[regionKey]||REGIONS.berk;
 const cls=region.classes[0],rarity=chooseRarity(rareBoost);
 // Mythical spawns ignore region classes and always land in levels 18-26.
 const mythicalRoll=roll(MYTHICAL_WILD_ODDS)===0;
 const myth=mythicalRoll?MYTHICALS[roll(MYTHICALS.length)]:null;
 const level=myth?MYTHICAL_MIN_LEVEL+roll(MYTHICAL_MAX_LEVEL-MYTHICAL_MIN_LEVEL+1):(wildMode?randomInt(41,100):rollHuntLevel());
 const alphaPool=ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes('alpha'));
 const useAlpha=!myth&&alphaPool.length>0&&randomInt(100)<ALPHA_WILD_CHANCE;
 const redFury=!myth&&!useAlpha&&cls==='strike'&&randomInt(100000)===0;
 let eligible;
 if(useAlpha)eligible=alphaPool;
 else{
  const pool=ALL_DRAGON_SPECIES.filter(d=>!d.classes?.includes('alpha')&&d.dragonClass===cls&&d.rarity===rarity&&d.species!=='Red Fury'&&!d.mythical);
  eligible=pool.length?pool:ALL_DRAGON_SPECIES.filter(d=>!d.classes?.includes('alpha')&&d.dragonClass===cls&&d.species!=='Red Fury'&&!d.evolutionStage&&!d.mythical);
 }
 const habitatWords={berk:['coast','rock','open'],forest:['forest'],volcano:['volcan','rock','lava'],ocean:['ocean','coast','sea','underwater'],storm:['storm','sky','cold'],ruins:['rock','forest'],sanctuary:[]}[regionKey]||[];
 const weighted=eligible.flatMap(d=>{const habitat=(speciesLore(d.baseSpecies||d.species)?.habitat||'').toLowerCase();const bonus=d.classes?.includes('alpha')?1:habitatWords.some(word=>habitat.includes(word))?3:1;return Array.from({length:bonus},()=>d);});
 const selected=myth?ALL_DRAGON_SPECIES.find(d=>d.species===myth.species):(redFury?ALL_DRAGON_SPECIES.find(d=>d.species==='Red Fury'):weighted[randomInt(weighted.length)]),species=selected.species,actualRarity=selected.rarity,tier=selected.powerTier||1;
 const classKey=selected.dragonClass,group=DRAGON_CLASSES[classKey],isAlpha=!!selected.classes?.includes('alpha');
 const profile=dragonProfile(species,classKey),stats=combatStats(species,classKey,level,tier);
 const info=mythicalInfo(species);
 return {id:cryptoRandom(),species,dragonClass:group.label,classes:selected.classes||[classKey],isAlpha,mythical:Boolean(info),mythicalClass:selected.mythicalClass,mythicalWeakness:info?.weakness,mythicalResist:info?.passive?.resist,ability:info?.ability,emoji:info?'🌟':redFury?'🔴':isAlpha?'👑':group.emoji,level,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
 armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated,
 role:profile.role,combatType:profile.type,rarity:actualRarity,region:regionKey,powerTier:tier,origin:selected.origin||'HTTYD',createdAt:Date.now()};
}
function cryptoRandom(){return String(randomInt(1,2147483647))+'-'+Date.now();}
