export const DAILY_QUESTS=Object.freeze([
 {id:'hunt',label:'Hunt 3 wild dragons',target:3,reward:1},
 {id:'catch',label:'Catch 1 wild dragon',target:1,reward:1},
 {id:'win',label:'Win 2 battles',target:2,reward:1},
 {id:'types',label:'Use 3 different move types',target:3,reward:2},
 {id:'strongwin',label:'Win a battle with 50% HP or more',target:1,reward:2}
]);
const todayKey=()=>new Date().toISOString().slice(0,10);
function freshQuests(){return {date:todayKey(),hunt:0,catch:0,win:0,types:0,strongwin:0,typesUsed:[],claimed:[]};}
export function currentQuests(p){
 if(!p.quests||p.quests.date!==todayKey())p.quests=freshQuests();
 else if(!Array.isArray(p.quests.typesUsed))p.quests.typesUsed=[];
 return p.quests;
}
export function recordQuest(p,key){
 const q=currentQuests(p);
 q[key]=(q[key]||0)+1;
}
export function recordMoveType(p,type){
 const q=currentQuests(p),key=String(type||'unknown').toLowerCase();
 if(!q.typesUsed.includes(key))q.typesUsed.push(key);
 q.types=q.typesUsed.length;
}
export function questById(id){return DAILY_QUESTS.find(q=>q.id===id)||null;}
