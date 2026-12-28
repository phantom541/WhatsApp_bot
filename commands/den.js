import {readDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
const clean=s=>String(s||'Unknown').replace(/[\r\n*_~`]/g,'').slice(0,70);
export default {name:'den',requiresStarter:true,description:'Show stored dragons and Colossi',async execute({sender,reply,prefix}){
 const p=(await readDatabase()).players?.[sender];if(!p)return reply('Register first with '+prefix+'register.');ensureCollection(p);
 const rider=clean(p.whatsappName||p.username||p.displayName||sender.split('@')[0]);
 const rows=p.den.map((id,index)=>{const d=p.dragons.find(x=>x.id===id);return d?'*'+(p.dragons.findIndex(x=>x.id===id)+1)+' - '+(d.isColossus||d.rarity==='Colossus'?'🌌 ':'🐉 ')+clean(d.species)+' Lv '+(d.level||1)+'*':null;}).filter(Boolean);
 return reply('🏡 *'+rider+'\'s den*\n\n'+(rows.join('\n')||'*Empty*')+'\n\n*[Use '+prefix+'pc <index_number> to see the stats of a dragon in your pc]*\n\nTransfer using collection number: '+prefix+'transfer <number> party.');
}};
