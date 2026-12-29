import {combatStats,dragonProfile} from './dragon-combat-profile.js';
import {randomInt} from 'node:crypto';
import {ALL_DRAGON_SPECIES,DRAGON_CLASSES} from './dragons.js';
import {speciesLore} from './species-lore.js';
export const REGIONS={
 berk:{name:'Berk Cliffs',classes:['stoker','tracker','sharp'],minLevel:17,maxLevel:28},
 forest:{name:'Whispering Forest',classes:['tracker','mystery','sharp'],minLevel:17,maxLevel:28},
 volcano:{name:'Volcanic Ridge',classes:['stoker','boulder'],minLevel:17,maxLevel:28},
 ocean:{name:'Tidal Depths',classes:['tidal','mystery'],minLevel:17,maxLevel:28},
 storm:{name:'Storm Peaks',classes:['strike','sharp'],minLevel:17,maxLevel:28},
 ruins:{name:'Ancient Ruins',classes:['mystery','boulder','strike'],minLevel:17,maxLevel:28},
 sanctuary:{name:'Hidden Sanctuary',classes:Object.keys(DRAGON_CLASSES),minLevel:17,maxLevel:28}
};
export const RARITIES=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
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
export function generateWild(regionKey='berk',rareBoost=0,wildMode=false){
 const region=REGIONS[regionKey]||REGIONS.berk;
 const cls=region.classes[randomInt(region.classes.length)],group=DRAGON_CLASSES[cls],rarity=chooseRarity(rareBoost);
 const level=wildMode?randomInt(41,100):rollHuntLevel();
 const redFury=cls==='strike'&&randomInt(100000)===0;
 const pool=ALL_DRAGON_SPECIES.filter(d=>d.dragonClass===cls&&d.rarity===rarity&&d.species!=='Red Fury');
 const eligible=pool.length?pool:ALL_DRAGON_SPECIES.filter(d=>d.dragonClass===cls&&d.species!=='Red Fury'&&!d.evolutionStage);
 const habitatWords={berk:['coast','rock','open'],forest:['forest'],volcano:['volcan','rock','lava'],ocean:['ocean','coast','sea','underwater'],storm:['storm','sky','cold'],ruins:['rock','forest'],sanctuary:[]}[regionKey]||[];
 const weighted=eligible.flatMap(d=>{const habitat=(speciesLore(d.baseSpecies||d.species)?.habitat||'').toLowerCase();const bonus=habitatWords.some(word=>habitat.includes(word))?3:1;return Array.from({length:bonus},()=>d);});
 const selected=redFury?ALL_DRAGON_SPECIES.find(d=>d.species==='Red Fury'):weighted[randomInt(weighted.length)],species=selected.species,actualRarity=selected.rarity,tier=selected.powerTier||1;
 const profile=dragonProfile(species,cls),stats=combatStats(species,cls,level,tier);
 return {id:cryptoRandom(),species,dragonClass:group.label,emoji:redFury?'🔴':group.emoji,level,hp:stats.maxHp,maxHp:stats.maxHp,attack:stats.attack,defense:stats.defense,speed:stats.speed,
 armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,explorerEstimated:stats.explorerEstimated,
 role:profile.role,combatType:profile.type,rarity:actualRarity,region:regionKey,powerTier:tier,origin:selected.origin||'HTTYD',createdAt:Date.now()};
}
function cryptoRandom(){return String(randomInt(1,2147483647))+'-'+Date.now();}
