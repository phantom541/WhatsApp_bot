// Dragon Bond: grows from battles won together. Bond tiers give a small, capped stat bonus.
export const BOND_MAX=100;
export const BOND_GAINS=Object.freeze({wild:2,dungeon:1,boss:3,pvp:3});
export const BOND_TIERS=Object.freeze([
 {min:0,name:'Wary',bonus:0},
 {min:25,name:'Trusted',bonus:0.05},
 {min:50,name:'Loyal',bonus:0.10},
 {min:75,name:'Bonded',bonus:0.15},
 {min:100,name:'Soulbound',bonus:0.20}
]);

export function bondValue(dragon){
 const n=Number(dragon?.bond);
 if(!Number.isFinite(n)||n<=0)return 0;
 return Math.min(BOND_MAX,Math.floor(n));
}

export function bondTier(dragon){
 const value=bondValue(dragon);
 let tier=BOND_TIERS[0];
 for(const entry of BOND_TIERS)if(value>=entry.min)tier=entry;
 return tier;
}

export function bondMultiplier(dragon){return 1+bondTier(dragon).bonus;}

export function addBond(dragon,amount){
 if(!dragon||typeof dragon!=='object')return null;
 const gain=Math.max(0,Math.floor(Number(amount)||0));
 const before=bondValue(dragon),from=bondTier(dragon);
 dragon.bond=Math.min(BOND_MAX,before+gain);
 const to=bondTier(dragon);
 return {gain:dragon.bond-before,value:dragon.bond,before,from:from.name,to:to.name,tierUp:to.name!==from.name,multiplier:1+to.bonus};
}

export function bondLine(dragon){
 const value=bondValue(dragon),tier=bondTier(dragon);
 const bonus=tier.bonus>0?'  •  +'+Math.round(tier.bonus*100)+'% ATK/DEF/SPD':'';
 return '💞 Bond: '+value+'/'+BOND_MAX+' ('+tier.name+')'+bonus;
}
