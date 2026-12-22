// COCO dragon stat engine. DreamWorks Explorer bars are treated as species ratings,
// converted to a 1-20 internal scale. At level 100, ratings map to 100-2000.
// Level scaling is linear; custom species use class-shaped fallback ratings until
// their Explorer profile is entered in SPECIES_RATINGS.
import {DRAGON_CLASSES} from './dragons.js';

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
// Explorer profile values can be added here as 1-20 ratings once each species' bars
// have been measured. Keep source measurements separate from inferred fallbacks.
export const SPECIES_RATINGS=Object.freeze({
 'Toothless':{attack:15,speed:20,armor:18,firepower:14,shotLimit:6,venom:0,jawStrength:6,stealth:18},
 'Stormfly':{attack:10,speed:8,armor:16,firepower:18,shotLimit:6,venom:16,jawStrength:5,stealth:10},
 'Cloudjumper':{attack:6,speed:8,armor:4,firepower:12,shotLimit:8,venom:0,jawStrength:5,stealth:10}
});
function hashSpecies(name){let h=2166136261;for(const c of String(name||'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function dragonRatings(species,dragonClass){
 const exact=SPECIES_RATINGS[species];if(exact)return {...exact};
 const key=Object.keys(DRAGON_CLASSES).find(k=>DRAGON_CLASSES[k].label.toLowerCase()===String(dragonClass||'').toLowerCase())||String(dragonClass||'strike').toLowerCase();
 const focus=CLASS_FOCUS[key]||CLASS_FOCUS.strike,h=hashSpecies(species);
 return Object.fromEntries(STAT_KEYS.map((stat,i)=>[stat,Math.max(2,Math.min(20,focus[stat]+(((h>>>(i*3%24))&7)-3))))]));
}
export function dragonLevelStats(species,dragonClass,level=100){
 const lv=Math.max(5,Math.min(100,Math.floor(Number(level)||5))),ratings=dragonRatings(species,dragonClass);
 const scaled=Object.fromEntries(STAT_KEYS.map(k=>[k,Math.round(ratings[k]*100*lv/100)]));
 const hpRating=Math.max(2,Math.min(20,Math.round((ratings.armor+ratings.attack+ratings.jawStrength)/3)));
 return {...scaled,level:lv,maxHp:Math.round(hpRating*100*lv/100),ratings};
}
