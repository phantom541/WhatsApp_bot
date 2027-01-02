import {ALL_DRAGON_SPECIES,dragonSpeciesInfo} from '../lib/dragons.js';
import {COLOSSI,createColossus} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {speciesMoves} from '../lib/moves.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {combatStats} from '../lib/dragon-combat-profile.js';
import {ensureCollection} from '../lib/collection.js';
import {normalizeEyes} from '../lib/sea-eyes.js';
import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {randomUUID} from 'node:crypto';
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,55);
const MAX_XP=2_000_000;

// Best four techniques for a level 100 dragon: strongest attacks first.
function bestMoves(dragon){
 const pool=speciesMoves({...dragon,level:100});
 return pool.filter(move=>Number(move.power)>0).sort((a,b)=>(Number(b.power)||0)-(Number(a.power)||0)).slice(0,4).map(move=>({...move}));
}
function upgradeDragon(existing,info){
 const stats=combatStats(info.species,info.dragonClass,100,info.powerTier);
 const d=existing||createCapturedDragon({species:info.species,level:100});
 Object.assign(d,{
  level:100,xp:MAX_XP,totalXp:MAX_XP,hp:stats.maxHp,maxHp:stats.maxHp,
  attack:stats.attack,defense:stats.defense,speed:stats.speed,
  armor:stats.armor,firepower:stats.firepower,shotLimit:stats.shotLimit,venom:stats.venom,
  jawStrength:stats.jawStrength,stealth:stats.stealth,explorerRatings:stats.explorerRatings,
  explorerEstimated:stats.explorerEstimated,isStarter:false,tradable:true,
  powerTier:info.powerTier,rarity:info.rarity
 });
 if(info.baseSpecies){d.baseSpecies=info.baseSpecies;d.evolutionStage=info.evolutionStage;}
 else{delete d.baseSpecies;delete d.evolutionStage;}
 d.moves=bestMoves(d);
 return d;
}
function upgradeColossus(existing,beast){
 const d=existing||createColossus(COLOSSI.findIndex(b=>b.id===beast.id));
 Object.assign(d,{level:100,xp:MAX_XP,totalXp:MAX_XP,hp:d.maxHp||beast.hp,maxHp:d.maxHp||beast.hp});
 d.moves=colossusMoves(d).map(move=>({...move}));
 return d;
}

export default {name:'allcreatures',aliases:['creaturelist','allspecies'],description:'Paginated full roster of every dragon and Colossus in COCO',async execute({args,reply,prefix,phone,sender}){
 const action=String(args[0]||'').toLowerCase();
 if(action==='get'){
  const result=await updateDatabase(db=>{
   if(roleOf(db,phone)!=='creator')return {error:'⛔ Only the Creator can use allcreatures get.'};
   const p=db.players?.[sender];
   if(!p)return {error:'Register first with '+prefix+'register.'};
   ensureCollection(p);
   const colossi=[];
   for(const beast of COLOSSI){
    let d=p.dragons.find(x=>x&&typeof x==='object'&&x.colossusId===beast.id);
    if(!d){d=upgradeColossus(null,beast);p.dragons.push(d);}
    else upgradeColossus(d,beast);
    colossi.push(d);
   }
   let granted=0;
   for(const info of ALL_DRAGON_SPECIES){
    let d=p.dragons.find(x=>x&&typeof x==='object'&&!x.isColossus&&x.species===info.species);
    if(!d){d=upgradeDragon(null,info);p.dragons.push(d);granted++;}
    else upgradeDragon(d,info);
   }
   // Put the Colossi at the top of the party. Everything else stays safely in the den.
   normalizeEyes(p);
   const colossusIds=colossi.map(d=>d.id);
   const allIds=[...colossusIds,...p.dragons.filter(d=>d&&!d.isColossus).map(d=>d.id)];
   const partyIds=colossusIds.slice(0,6);
   p.party=partyIds;
   p.den=allIds.filter(id=>!partyIds.includes(id));
   for(const d of p.dragons)if(d&&d.id!=null&&!partyIds.includes(d.id)&&!p.den.includes(d.id))p.den.push(d.id);
   return {total:p.dragons.length,newDragons:granted,colossi:colossi.length,party:partyIds.length,den:p.den.length};
  });
  if(result.error)return reply(result.error);
  return reply('✅ *CREATOR ROSTER COMPLETE*\n🐉 '+result.total+' creatures ('+result.newDragons+' new dragons + '+result.colossi+' Colossi)\n🏮 Party: '+result.party+' Colossi on top\n🏡 Den: '+result.den+' creatures\n⭐ All level 100 • max stats • '+MAX_XP.toLocaleString('en-US')+' XP • best movesets');
 }
 const roster=[...ALL_DRAGON_SPECIES.map(d=>({name:d.species,kind:'🐉 Dragon'})),...COLOSSI.map(d=>({name:d.name,kind:'🌌 Colossus'}))];
 const page=Number(args[0]||1),size=25,total=Math.ceil(roster.length/size);
 if(!Number.isInteger(page)||page<1||page>total)return reply('Choose page 1-'+total+'. Usage: '+prefix+'allcreatures <page>'+(roleOf(await readDatabase(),phone)==='creator'?' | '+prefix+'allcreatures get':''));
 return reply('📚 *COCO CREATURE INDEX*\n🐉 Dragons + 🌌 Colossi\nPage '+page+'/'+total+' • '+roster.length+' entries\n━━━━━━━━━━━━━━━━━━\n'+roster.slice((page-1)*size,page*size).map((d,i)=>((page-1)*size+i+1)+'. '+d.kind+' • '+clean(d.name)).join('\n')+'\n━━━━━━━━━━━━━━━━━━\nNext: '+prefix+'allcreatures '+(page===total?1:page+1)+'\nLookup: '+prefix+'dragon <species or number> | '+prefix+'colossus search <name>');
}};
