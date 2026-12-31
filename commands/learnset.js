import {ALL_DRAGON_SPECIES,DRAGON_CLASSES,dragonSpeciesById,searchDragonCatalog} from '../lib/dragons.js';
import {COLOSSI} from '../lib/colossi.js';
import {colossusMoves} from '../lib/colossus-moves.js';
import {speciesMoves,moveLearnSchedule,elementForSpecies,MOVE_TYPES,ELEMENT_TYPES,TYPE_MOVE_LISTS,NORMAL_ATTACK_NAMES} from '../lib/moves.js';
import {safe} from '../lib/theme.js';

const BASE_SPECIES=ALL_DRAGON_SPECIES.filter(d=>!d.evolutionStage);
const PAGE_SIZE=20;

function typeInfo(key){
 const meta=MOVE_TYPES[String(key||'').toLowerCase()];
 return meta?meta.icon+' '+meta.label:String(key||'Unknown');
}
function formatMove(move,levelLabel,species){
 const meta=MOVE_TYPES[String(move.element||move.type||'').toLowerCase()];
 const icon=meta?.icon||'✨';
 const label=meta?.label||String(move.type||'Unknown');
 const prefix=species+' · ';
 const base=String(move.name||'').startsWith(prefix)?move.name.slice(prefix.length):move.name;
 const status=move.status===true||Number(move.accuracy)===0;
 return [
  '▸ '+levelLabel+' • '+safe(base)+'  '+icon+' '+label,
  '   ⚔ PWR '+(Number(move.power)||0)+' • 🎯 ACC '+(Number(move.accuracy)||0)+'%'+(status?' • ✦ STATUS':'')+' • 🔋 PP '+(move.maxPP??move.pp??'—'),
  '   📜 '+safe(move.description||'No description.')
 ].join('\n');
}
function speciesDetail(dragon){
 const species=dragon.species,dragonClass=dragon.dragonClass,powerTier=dragon.powerTier;
 const element=elementForSpecies(species,dragonClass),meta=MOVE_TYPES[element];
 const pool=speciesMoves({species,dragonClass,powerTier,level:100});
 const schedule=moveLearnSchedule({species,dragonClass,powerTier});
 const levelOf=new Map(schedule.map(entry=>[entry.name,entry.level]));
 const rows=pool.map((move,index)=>{
  const lv=levelOf.get(move.name);
  const order=lv??(index<=2?0:995);
  const label=lv?('Lv '+String(lv).padStart(3,'0')):index<=2?'START':'SIGNATURE';
  return {order,index,line:formatMove(move,'['+label+']',species)};
 });
 rows.sort((a,b)=>a.order-b.order||a.index-b.index);
 const classElements=(TYPE_MOVE_LISTS[String(dragonClass||'').toLowerCase()]||[]).map(typeInfo).join(', ');
 const normalCount=pool.filter(move=>move.element==='normal').length;
 const statusCount=pool.filter(move=>move.status===true||Number(move.accuracy)===0).length;
 return [
  '✦ *MOVESET • '+safe(species)+'*',
  'Class: '+safe(DRAGON_CLASSES[String(dragonClass||'').toLowerCase()]?.label||dragonClass)+'  •  Element: '+(meta?meta.icon+' '+meta.label:'Unknown'),
  'Techniques: '+pool.length+' total ('+normalCount+' Normal shared + '+(pool.length-normalCount)+' '+safe(meta?.label||'elemental')+')',
  'Status moves in pool: '+statusCount+' (PWR 0, ACC 0)',
  '',
  rows.map(row=>row.line).join('\n'),
  '',
  '━━━━━━━━━━ ✦ ━━━━━━━━━━',
  '⭐ Normal moves are shared by every dragon: '+NORMAL_ATTACK_NAMES.slice(0,4).join(', ')+'...',
  '🎲 Learn levels are random per species.',
  'Class elements: '+classElements
 ].join('\n');
}
function colossusDetail(index){
 const beast=COLOSSI[index];
 const moves=colossusMoves({...beast,colossusId:beast.id,species:beast.name});
 return ['✦ *COLOSSUS MOVESET • '+safe(beast.name)+'*','Type: '+typeInfo(beast.type)+'  •  All six moves are innate.','',moves.map(move=>formatMove(move,'[INNATE]',beast.name)).join('\n')].join('\n');
}
function listSpecies(page){
 const total=Math.ceil(BASE_SPECIES.length/PAGE_SIZE);
 const safePage=Math.min(total,Math.max(1,page));
 const start=(safePage-1)*PAGE_SIZE;
 const rows=BASE_SPECIES.slice(start,start+PAGE_SIZE).map((d,i)=>{
  const element=elementForSpecies(d.species,d.dragonClass),meta=MOVE_TYPES[element];
  return (start+i+1)+'. '+safe(d.species)+' • '+safe(d.dragonClass)+(meta?' • '+meta.icon+' '+meta.label:'');
 });
 return ['📖 *DRAGON MOVESET INDEX*','Page '+safePage+'/'+total+' • '+BASE_SPECIES.length+' base species','',rows.join('\n'),'','Next page: learnset page '+(safePage===total?1:safePage+1),'Lookup: learnset <dragon name or number>'].join('\n');
}
function typesList(){
 const lines=Object.entries(TYPE_MOVE_LISTS).map(([cls,list])=>'*'+cls.toUpperCase()+'*: '+list.map(typeInfo).join(', '));
 return ['🎨 *'+ELEMENT_TYPES.length+' DRAGON MOVE TYPES*','Every dragon also gets Normal moves shared by all dragons.','Each dragon uses ONE elemental type from its class list.','',...lines,'','Status moves have 0 power and 0 accuracy. Attack moves deal damage.'].join('\n');
}

export default {
 name:'learnset',
 aliases:['learnsets','movepool','movelist'],
 description:'Browse any dragon moveset with learn levels, types and move descriptions',
 async execute({args,reply,prefix}){
  const first=String(args[0]||'').toLowerCase();
  if(!args.length||first==='list')return reply(listSpecies(1));
  if(first==='page')return reply(listSpecies(Number(args[1])||1));
  if(first==='types'||first==='elements')return reply(typesList());
  if(['colossus','colossi'].includes(first)){
   const query=args.slice(1).join(' ').trim().toLowerCase();
   if(!query)return reply('🌌 *COLOSSUS MOVESETS*\n'+COLOSSI.map((b,i)=>(i+1)+'. '+safe(b.name)+' • '+typeInfo(b.type)).join('\n')+'\n\nUse '+prefix+'learnset colossus <name>.');
   let index=COLOSSI.findIndex(b=>b.id===query||b.name.toLowerCase().includes(query));
   if(index<0){
    const parts=query.split(/\s+/);
    index=COLOSSI.findIndex(b=>parts.every(part=>b.name.toLowerCase().includes(part)));
   }
   if(index<0)return reply('Colossus not found. Use '+prefix+'learnset colossus.');
   return reply(colossusDetail(index));
  }
  const query=args.join(' ').trim();
  let dragon=null;
  if(/^#?\d+$/.test(query)){
   dragon=dragonSpeciesById(Number(query.replace('#','')));
   if(!dragon)return reply('No dragon has that bestiary number. Highest number is '+ALL_DRAGON_SPECIES.length+'.');
  }else{
   const colossusMatch=COLOSSI.findIndex(b=>b.name.toLowerCase()===query.toLowerCase());
   if(colossusMatch>=0)return reply(colossusDetail(colossusMatch));
   const matches=searchDragonCatalog(query,12);
   if(!matches.length)return reply('No dragon found for: '+safe(query)+'. Try '+prefix+'learnset list or '+prefix+'learnset <full name>.');
   if(matches.length>1)return reply('🔎 *MOVESET SEARCH*\nMatches for: '+safe(query)+'\n'+matches.map(d=>'• '+safe(d.species)+(d.archiveOnly?' (archive only)':'')).join('\n')+'\n\nUse the full dragon name to see its moveset.');
   dragon=matches[0];
   if(dragon.archiveOnly)return reply('That creature is an archive-only entry and has no battle moveset.');
  }
  const info=ALL_DRAGON_SPECIES.find(d=>d.species===dragon.species)||dragon;
  return reply(speciesDetail(info));
 }
};
