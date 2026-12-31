// Exploration: riders explore their current region, raise region progress and uncover secrets.
import {randomInt} from 'node:crypto';
import {REGIONS} from './regions.js';
import {addBond,BOND_GAINS} from './bond.js';
import {activeDragon} from './collection.js';
import {creditCurrency} from './economy.js';
import {giveItem,canGiveItem} from './items.js';
import {exposeDragon,corruptionExposureForRegion,PURIFY_ITEM,CORRUPTION_MATERIAL_NAMES} from './corruption.js';

export const EXPLORE_COOLDOWN_MS=120000;
export const EXPLORE_STATUS_MAX=100;
export const EXPLORATION_REWARDS=Object.freeze({secretBond:1});
const LOOT_ITEMS=Object.freeze(['potion','superpotion','rarebait','xpmanual']);
const ITEM_NAMES=Object.freeze({potion:'Potion',superpotion:'Super Potion',rarebait:'Rare Bait',xpmanual:'XP Manual',firestone:'Fire Stone',waterstone:'Water Stone',thunderstone:'Thunder Stone',earthstone:'Earth Stone',windstone:'Wind Stone',shadowstone:'Shadow Stone',lightstone:'Light Stone'});
const secret=(id,name,icon,at,coins,item,text)=>({id,name,icon,at,coins,item,text});
export const EXPLORATION_SECRETS=Object.freeze({
 berk:[
  secret('berk-nest','Hidden Nest','🥚',25,400,'potion','A warm nest sits behind the sea rocks.'),
  secret('berk-cave','Tide Cave','🌊',50,700,'rarebait','A cave opens when the tide pulls back.'),
  secret('berk-lookout','Old Lookout','🔭',75,1100,'xpmanual','A broken lookout tower holds an old rider map.'),
  secret('berk-heart','Heart of the Cliffs','💎',100,2000,'thunderstone','The cliffs hum with old storm energy.')
 ],
 forest:[
  secret('forest-grove','Whispering Grove','🌲',25,400,'potion','The trees whisper when the wind turns.'),
  secret('forest-shrine','Moss Shrine','⛩️',50,700,'rarebait','A mossy shrine hides a small offering.'),
  secret('forest-rootgate','Root Gate','🌱',75,1100,'xpmanual','The roots form a doorway into the old woods.'),
  secret('forest-heart','Heart of the Forest','💚',100,2000,'earthstone','An ancient seed glows at the forest core.')
 ],
 volcano:[
  secret('volcano-vent','Smoking Vent','♨️',25,400,'potion','A hot vent breathes ash and sparks.'),
  secret('volcano-forge','Ruined Forge','🔨',50,700,'rarebait','An old forge still holds a warm tool.'),
  secret('volcano-obsidian','Obsidian Field','🪨',75,1100,'xpmanual','Black glass mirrors the glowing sky.'),
  secret('volcano-heart','Heart of the Volcano','🔥',100,2000,'firestone','A single flame burns with calm heat.')
 ],
 ocean:[
  secret('ocean-reef','Coral Reef','🪸',25,400,'potion','Bright coral hides a small cache.'),
  secret('ocean-wreck','Sunken Boat','⛵',50,700,'rarebait','A sunken boat rocks in the current.'),
  secret('ocean-trench','Echo Trench','🌀',75,1100,'xpmanual','The deep trench echoes with old songs.'),
  secret('ocean-heart','Heart of the Sea','💙',100,2000,'waterstone','A blue stone pulses with the tide.')
 ],
 storm:[
  secret('storm-ridge','Lightning Ridge','⚡',25,400,'potion','Sparks jump between the high stones.'),
  secret('storm-arch','Sky Arch','🌈',50,700,'rarebait','A stone arch points to a hidden path.'),
  secret('storm-eye','Eye of the Storm','🌪️',75,1100,'xpmanual','The air is calm inside the spinning wind.'),
  secret('storm-heart','Heart of the Peaks','🌩️',100,2000,'windstone','The storm answers with a soft hum.')
 ],
 ruins:[
  secret('ruins-hall','Broken Hall','🏛️',25,400,'potion','Old carvings line the broken wall.'),
  secret('ruins-vault','Sealed Vault','🚪',50,700,'rarebait','A sealed vault accepts an old sign.'),
  secret('ruins-tower','Rune Tower','🗼',75,1100,'xpmanual','Runes glow as you climb the tower.'),
  secret('ruins-heart','Heart of the Ruins','🟣',100,2000,'shadowstone','A dark stone waits on an empty throne.')
 ],
 sanctuary:[
  secret('sanctuary-pool','Clear Pool','💧',25,400,'potion','The pool is still and clean.'),
  secret('sanctuary-garden','Quiet Garden','🌿',50,700,'rarebait','Rare herbs grow in ordered rows.'),
  secret('sanctuary-chapel','Forest Chapel','⛪',75,1100,'xpmanual','A small chapel keeps a rider journal.'),
  secret('sanctuary-heart','Heart of the Sanctuary','✨',100,2000,'lightstone','Warm light gathers in the center.')
 ]
});

const cleanProgress=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.min(EXPLORE_STATUS_MAX,Math.floor(n)):0;};
const cleanCount=value=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.floor(n):0;};

export function currentExploreRegion(p){
 const key=String(p?.region||'').toLowerCase();
 return REGIONS[key]?key:'berk';
}

export function explorationState(p,regionKey){
 if(!p||typeof p!=='object')return null;
 if(!p.exploration||typeof p.exploration!=='object'||Array.isArray(p.exploration))p.exploration={};
 const key=REGIONS[regionKey]?regionKey:'berk';
 const cur=p.exploration[key];
 const state=cur&&typeof cur==='object'&&!Array.isArray(cur)?cur:{};
 state.progress=cleanProgress(state.progress);
 state.visits=cleanCount(state.visits);
 state.discoveries=Array.isArray(state.discoveries)?state.discoveries.filter(id=>typeof id==='string'):[];
 state.lastExploreAt=Number.isFinite(Number(state.lastExploreAt))?Math.max(0,Number(state.lastExploreAt)):0;
 p.exploration[key]=state;
 return state;
}

export function explorationSecrets(regionKey){
 return EXPLORATION_SECRETS[regionKey]||EXPLORATION_SECRETS.berk;
}

export function exploreRegion(db,playerId,now=Date.now()){
 const p=db?.players?.[playerId];
 if(!p)return {error:'Register as a rider first.'};
 const regionKey=currentExploreRegion(p),region=REGIONS[regionKey],state=explorationState(p,regionKey);
 const elapsed=now-state.lastExploreAt;
 if(state.lastExploreAt>0&&elapsed<EXPLORE_COOLDOWN_MS){
  return {error:'You need to rest before exploring again. Try again in '+Math.ceil((EXPLORE_COOLDOWN_MS-elapsed)/1000)+'s.'};
 }
 state.lastExploreAt=now;
 state.visits+=1;
 p.exploreCount=(Number(p.exploreCount)||0)+1;
 const oldProgress=state.progress;
 const gain=randomInt(6,12);
 state.progress=Math.min(EXPLORE_STATUS_MAX,oldProgress+gain);
 const items=[],events=[];
 let coins=0,text='';
 const roll=randomInt(100);
 if(roll<45){
  coins=randomInt(120,321)+gain*20;
  text='You search '+region.name+' and find a hidden purse of Berries.';
 }else if(roll<75){
  const itemId=LOOT_ITEMS[randomInt(LOOT_ITEMS.length)];
  if(canGiveItem(p,itemId,1)&&giveItem(p,itemId,1)){items.push({id:itemId,name:ITEM_NAMES[itemId]||itemId});text='You uncover a supply cache in '+region.name+'.';}
  else{coins=220;text='You find an old supply cache, but your bag is full. You keep the spare Berries instead.';}
 }else{
  coins=randomInt(40,121);
  text='You follow old tracks through '+region.name+'.';
 }
 if(coins>0){
  const credited=creditCurrency(p,coins);
  if(credited?.error)coins=0;
 }
 const discovered=[];
 let bond=null;
 for(const entry of explorationSecrets(regionKey)){
  if(entry.at<=oldProgress||entry.at>state.progress||state.discoveries.includes(entry.id))continue;
  state.discoveries.push(entry.id);
  discovered.push({...entry});
  if(entry.coins){
   const credited=creditCurrency(p,entry.coins);
   if(!credited?.error)coins+=entry.coins;
  }
  if(entry.item&&canGiveItem(p,entry.item,1)&&giveItem(p,entry.item,1))items.push({id:entry.item,name:ITEM_NAMES[entry.item]||entry.item});
  const dragon=activeDragon(p);
  if(dragon){
   const result=addBond(dragon,BOND_GAINS.explore);
   if(result)bond={species:dragon.species,...result};
  }
 }
 if(discovered.length)events.push('Secret found! '+discovered.map(d=>d.icon+' '+d.name).join(', '));
 let corruption=null,material=null;
 const exposure=corruptionExposureForRegion(regionKey);
 if(exposure>0){
  const dragon=activeDragon(p);
  if(dragon){
   const before=Number(dragon.corruption)||0;
   const result=exposeDragon(dragon,exposure);
   if(result)corruption={...result,before,species:dragon.species};
  }
  if(randomInt(100)<25&&canGiveItem(p,PURIFY_ITEM,1)&&giveItem(p,PURIFY_ITEM,1))material={id:PURIFY_ITEM,name:CORRUPTION_MATERIAL_NAMES[PURIFY_ITEM]||PURIFY_ITEM};
 }
 if(material)events.push('Corruption material found: '+material.name);
 return {
  ok:true,
  region:regionKey,
  regionName:region.name,
  oldProgress,
  progress:state.progress,
  gain:state.progress-oldProgress,
  visits:state.visits,
  coins,
  items,
  text,
  discovered,
  bond,
  corruption,
  material,
  events,
  totalDiscoveries:state.discoveries.length,
  totalSecrets:explorationSecrets(regionKey).length
 };
}

export function explorationProgressLine(p,regionKey=currentExploreRegion(p)){
 const region=REGIONS[regionKey]||REGIONS.berk;
 const state=explorationState(p,regionKey);
 const total=explorationSecrets(regionKey).length;
 const bar='█'.repeat(Math.round((state.progress/EXPLORE_STATUS_MAX)*10))+'░'.repeat(10-Math.round((state.progress/EXPLORE_STATUS_MAX)*10));
 return '🧭 '+region.name+': '+state.progress+'/'+EXPLORE_STATUS_MAX+' '+bar+'  •  Secrets '+state.discoveries.length+'/'+total+'  •  Visits '+state.visits;
}

export function explorationStatusLines(p){
 const lines=[];
 for(const key of Object.keys(REGIONS))lines.push(explorationProgressLine(p,key));
 return lines;
}
