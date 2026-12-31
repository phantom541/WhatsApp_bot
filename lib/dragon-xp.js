// Shared dragon XP helpers. This file has no imports so dragons.js can use it without a cycle.
export const MAX_LEVEL = 100;
export const xpNeeded = level => Math.max(30, 20 + Math.floor(level) * 10);
// One shared view of dragon XP so battle cards, !party and !dragon show the same numbers.
export function dragonXpState(dragon){
 const level=Math.max(1,Math.min(MAX_LEVEL,Math.floor(Number(dragon?.level)||1)));
 const rawXp=Number(dragon?.xp);
 const xp=Number.isFinite(rawXp)?Math.max(0,Math.floor(rawXp)):0;
 const maxed=level>=MAX_LEVEL;
 const needed=Math.max(0,xpNeeded(level));
 const storedTotal=Number(dragon?.totalXp);
 const totalXp=Math.max(xp,Number.isFinite(storedTotal)?Math.max(0,Math.floor(storedTotal)):0);
 return {level,xp,needed,toNext:maxed?0:Math.max(0,needed-xp),totalXp,maxed};
}
