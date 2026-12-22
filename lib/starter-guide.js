// Starter selection encyclopedia. All 28 choices are intentionally weak Level 1 companions.
import { DRAGON_CLASSES, STARTER_ROSTER } from './dragons.js';
const summaries={
 'Night Terror':'Tiny, nervous and quick to scatter; a fragile beginner companion.',
 'Speed Stinger':'Small and speedy, but easily overwhelmed in a direct fight.',
 'Thunderclap':'A young, low-power flyer with limited stamina.',
 'Raincutter':'A light-bodied dragon that relies on evasion rather than strength.',
 'Terrible Terror':'Small fire-breather with short range and low endurance.',
 'Fireworm':'A tiny heat-loving dragon with very modest combat ability.',
 'Hobgobbler':'A little scavenger dragon with weak attacks and poor defense.',
 'Typhoomerang':'A young flame dragon whose fire is brief and tiring.',
 'Gronckle':'A small, slow dragon with beginner-level strength and limited speed.',
 'Whispering Death':'A young burrowing dragon with weak early attacks.',
 'Catastrophic Quaken':'A small Boulder dragon that struggles against stronger foes.',
 'Cavern Crasher':'A cave-dweller with low stamina and modest defense.',
 'Hideous Zippleback':'A young two-headed dragon still learning coordination.',
 'Snaptrapper':'A small ambush dragon with limited durability.',
 'Armorwing':'A young armored dragon whose protection is still developing.',
 'Changewing':'A little stealth dragon with weak direct attacks.',
 'Scauldron':'A young aquatic dragon with low early endurance.',
 'Seashocker':'A small sea dragon that is fragile outside its element.',
 'Thunderdrum':'A young sonic dragon with a weak, tiring roar.',
 'Tide Glider':'A small swimmer with limited offense and defense.',
 'Grim Gnasher':'A small Sharp dragon with weak early strikes.',
 'Razorwhip':'A young blade-tailed dragon whose precision is still developing.',
 'Timberjack':'A small winged dragon with modest strength and stamina.',
 'Deadly Nadder':'A young Tracker dragon with beginner-level stats.',
 'Rumblehorn':'A young tracker with a weak charge and low stamina.',
 'Mudraker':'A small ground dragon with limited speed and power.',
 'Trackerling':'A tiny tracker dragon with weak senses and little combat experience.',
 'Trail Sniffer':'A very small, timid tracker dragon with poor combat skills.'
};
const detail=(species,dragonClass)=>({
 summary:summaries[species]||'A very weak beginner dragon with plenty of room to grow.',
 overview:summaries[species]||'A fragile beginner companion with modest abilities and room to improve.',
 habitat:'Varied dragon habitats',
 temperament:'Young, cautious, and still learning',
 style:'Beginner fighter that needs training and support',
 strengths:'Growth potential, easy early training',
 tradeoff:'Low starting power, HP, and combat experience',
 signature:dragonClass.ability,
 tip:'Train carefully and build experience before challenging stronger dragons.'
});
export const STARTER_GUIDE=Object.freeze(Object.fromEntries(Object.entries(STARTER_ROSTER).flatMap(([key,names])=>names.map(species=>[species,detail(species,DRAGON_CLASSES[key])]))));
export const STARTER_ORDER=Object.freeze(Object.values(STARTER_ROSTER).flat());
