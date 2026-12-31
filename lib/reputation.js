// Rider Reputation: three tracks that grow from actions the player already does.
export const REPUTATION_TRACKS=Object.freeze({
 hunter:{name:'Hunter',icon:'🎯',description:'Grow this by catching wild dragons, clearing dungeon floors and defeating Colossi.'},
 protector:{name:'Protector',icon:'🛡️',description:'Grow this by winning battles with half HP or more and by caring for dragons with Bond Treats.'},
 rider:{name:'Rider',icon:'🐉',description:'Grow this by winning battles, PvP duels, dungeon floors and tournaments.'}
});
export const REPUTATION_RANKS=Object.freeze([
 {min:0,name:'Novice'},
 {min:25,name:'Skilled'},
 {min:75,name:'Expert'},
 {min:150,name:'Master'},
 {min:300,name:'Legend'}
]);
export const REPUTATION_GAINS=Object.freeze({
 capture:{hunter:3},
 wildWin:{rider:1},
 strongWin:{protector:1},
 dungeonFloor:{hunter:1,rider:1},
 dungeonBoss:{hunter:3,rider:2},
 colossus:{hunter:4,rider:3},
 pvpWin:{rider:2},
 bondTreat:{protector:1},
 tournamentWin:{rider:5},
 raidWin:{hunter:4,rider:3},
 sovereignWin:{hunter:5,rider:5}
});
const TRACK_KEYS=Object.keys(REPUTATION_TRACKS);

export function ensureReputation(p){
 if(!p||typeof p!=='object')return {hunter:0,protector:0,rider:0};
 const source=p.reputation&&typeof p.reputation==='object'&&!Array.isArray(p.reputation)?p.reputation:{};
 const clean={};
 for(const key of TRACK_KEYS){
  const n=Number(source[key]);
  clean[key]=Number.isFinite(n)&&n>0?Math.floor(n):0;
 }
 p.reputation=clean;
 return clean;
}

export function reputationOf(p){return ensureReputation(p);}

export function reputationRank(points){
 const value=Math.max(0,Math.floor(Number(points)||0));
 let matched=REPUTATION_RANKS[0];
 for(const rank of REPUTATION_RANKS)if(value>=rank.min)matched=rank;
 return matched;
}

export function nextReputationRank(points){
 const value=Math.max(0,Math.floor(Number(points)||0));
 const current=reputationRank(value);
 const index=REPUTATION_RANKS.findIndex(rank=>rank.name===current.name);
 const next=REPUTATION_RANKS[index+1]||null;
 return next?{...next,remaining:Math.max(0,next.min-value)}:null;
}

export function recordReputation(p,event){
 if(!p||typeof p!=='object')return [];
 const gains=REPUTATION_GAINS[event];
 if(!gains)return [];
 const rep=ensureReputation(p),changes=[];
 for(const [track,amount] of Object.entries(gains)){
  if(!TRACK_KEYS.includes(track)||!(amount>0))continue;
  const before=rep[track],from=reputationRank(before).name;
  rep[track]=before+Math.floor(amount);
  const to=reputationRank(rep[track]).name;
  changes.push({track,name:REPUTATION_TRACKS[track].name,amount:Math.floor(amount),total:rep[track],rank:to,rankedUp:to!==from});
 }
 return changes;
}

export function reputationSummary(p){
 const rep=ensureReputation(p);
 return TRACK_KEYS.map(key=>{
  const track=REPUTATION_TRACKS[key],value=rep[key],rank=reputationRank(value).name,next=nextReputationRank(value);
  return track.icon+' '+track.name+': '+value+'  •  '+rank+(next?' ('+next.remaining+' to '+next.name+')':' (top rank)');
 });
}
