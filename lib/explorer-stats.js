// COCO dragon stat engine. DreamWorks Explorer bars use a 1-20 rating scale.
// At level 100, each rating maps to 100-2000. Level scaling is linear.
// Profiles are gameplay estimates, not verified official DreamWorks Explorer values.
// Known species have manually authored profiles; other species use class fallback estimates.
export const STAT_KEYS=Object.freeze(['attack','speed','armor','firepower','shotLimit','venom','jawStrength','stealth']);
const CLASS_FOCUS={
 strike:{attack:17,speed:20,armor:12,firepower:17,shotLimit:14,venom:8,jawStrength:12,stealth:17},
 stoker:{attack:17,speed:12,armor:14,firepower:20,shotLimit:18,venom:10,jawStrength:14,stealth:10},
 boulder:{attack:15,speed:8,armor:20,firepower:12,shotLimit:12,venom:8,jawStrength:19,stealth:8},
 mystery:{attack:13,speed:15,armor:13,firepower:15,shotLimit:14,venom:17,jawStrength:13,stealth:20},
 tidal:{attack:17,speed:12,armor:18,firepower:18,shotLimit:14,venom:13,jawStrength:19,stealth:12},
 sharp:{attack:18,speed:18,armor:14,firepower:14,shotLimit:13,venom:12,jawStrength:15,stealth:14},
 tracker:{attack:16,speed:17,armor:14,firepower:18,shotLimit:16,venom:18,jawStrength:13,stealth:15}
};
export const SPECIES_RATINGS=Object.freeze({
 'Toothless':{attack:15,speed:20,armor:18,firepower:14,shotLimit:6,venom:0,jawStrength:6,stealth:18},
 'Stormfly':{attack:10,speed:8,armor:16,firepower:18,shotLimit:6,venom:16,jawStrength:5,stealth:10},
 'Cloudjumper':{attack:6,speed:8,armor:4,firepower:12,shotLimit:8,venom:0,jawStrength:5,stealth:10},\n 'Night Fury':{attack:15,speed:20,armor:18,firepower:14,shotLimit:6,venom:0,jawStrength:6,stealth:18},\n 'Light Fury':{attack:14,speed:20,armor:17,firepower:14,shotLimit:6,venom:0,jawStrength:6,stealth:19},\n 'Skrill':{attack:16,speed:18,armor:13,firepower:20,shotLimit:8,venom:0,jawStrength:10,stealth:13},\n 'Gronckle':{attack:12,speed:5,armor:20,firepower:13,shotLimit:4,venom:0,jawStrength:18,stealth:6},\n 'Thunderdrum':{attack:15,speed:8,armor:17,firepower:18,shotLimit:6,venom:0,jawStrength:19,stealth:5},\n 'Deadly Nadder':{attack:15,speed:14,armor:13,firepower:16,shotLimit:6,venom:18,jawStrength:12,stealth:13},\n 'Monstrous Nightmare':{attack:17,speed:12,armor:15,firepower:19,shotLimit:7,venom:0,jawStrength:16,stealth:8},\n 'Hideous Zippleback':{attack:14,speed:10,armor:15,firepower:18,shotLimit:7,venom:16,jawStrength:16,stealth:9},\n 'Razorwhip':{attack:16,speed:17,armor:14,firepower:14,shotLimit:6,venom:0,jawStrength:13,stealth:13},\n 'Speed Stinger':{attack:13,speed:20,armor:10,firepower:11,shotLimit:3,venom:15,jawStrength:8,stealth:15},\n 'Snow Wraith':{attack:15,speed:14,armor:15,firepower:17,shotLimit:6,venom:0,jawStrength:13,stealth:15},\n 'Stormcutter':{attack:14,speed:17,armor:14,firepower:14,shotLimit:6,venom:0,jawStrength:12,stealth:15},\n 'Death Song':{attack:15,speed:12,armor:13,firepower:17,shotLimit:6,venom:16,jawStrength:10,stealth:13},\n 'Eruptodon':{attack:15,speed:7,armor:20,firepower:20,shotLimit:6,venom:0,jawStrength:18,stealth:5},\n 'Rumblehorn':{attack:15,speed:14,armor:17,firepower:14,shotLimit:5,venom:0,jawStrength:17,stealth:9},\n 'Scauldron':{attack:14,speed:9,armor:18,firepower:16,shotLimit:5,venom:0,jawStrength:17,stealth:10}
});
function hashSpecies(name){let h=2166136261;for(const c of String(name||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function dragonRatings(species,dragonClass){
 const exact=SPECIES_RATINGS[species];if(exact)return {...exact};
 const key=String(dragonClass||'strike').toLowerCase().replace(/[^a-z]/g,'');
 const focus=CLASS_FOCUS[key]||CLASS_FOCUS.strike,h=hashSpecies(species);
 return Object.fromEntries(STAT_KEYS.map((stat, i) => {
  const variation = ((h >>> (i * 3 % 24)) & 7) - 3;
  const rating = focus[stat] + variation;
  return [stat, Math.max(2, Math.min(20, rating))];
 }));
}
export function dragonLevelStats(species,dragonClass,level=100){
 const lv=Math.max(5,Math.min(100,Math.floor(Number(level)||5))),ratings=dragonRatings(species,dragonClass);
 const scaled=Object.fromEntries(STAT_KEYS.map(k=>[k,Math.round(ratings[k]*100*lv/100)]));
 const hpRating=Math.max(2,Math.min(20,Math.round((ratings.armor+ratings.attack+ratings.jawStrength)/3)));
 return {...scaled,level:lv,maxHp:Math.round(hpRating*100*lv/100),ratings,estimated:true};
}
