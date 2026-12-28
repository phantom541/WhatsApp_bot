import {ALL_DRAGON_SPECIES} from '../lib/dragons.js';
import {COLOSSI} from '../lib/colossi.js';
const clean=s=>String(s||'').replace(/[\r\n*_~`]/g,'').slice(0,55);
export default {name:'allcreatures',aliases:['creaturelist','allspecies'],description:'Paginated full roster of every dragon and Colossus in COCO',async execute({args,reply,prefix}){
 const roster=[...ALL_DRAGON_SPECIES.map(d=>({name:d.species,kind:'🐉 Dragon'})),...COLOSSI.map(d=>({name:d.name,kind:'🌌 Colossus'}))];
 const page=Number(args[0]||1),size=25,total=Math.ceil(roster.length/size);
 if(!Number.isInteger(page)||page<1||page>total)return reply('Choose page 1-'+total+'. Usage: '+prefix+'allcreatures <page>');
 return reply('📚 *COCO CREATURE INDEX*\n🐉 Dragons + 🌌 Colossi\nPage '+page+'/'+total+' • '+roster.length+' entries\n━━━━━━━━━━━━━━━━━━\n'+roster.slice((page-1)*size,page*size).map((d,i)=>((page-1)*size+i+1)+'. '+d.kind+' • '+clean(d.name)).join('\n')+'\n━━━━━━━━━━━━━━━━━━\nNext: '+prefix+'allcreatures '+(page===total?1:page+1)+'\nLookup: '+prefix+'dragon <species or number> | '+prefix+'colossus search <name>');
}};