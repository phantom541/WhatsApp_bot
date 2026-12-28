import {readDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
const clean=s=>String(s||'Unknown').replace(/[\r\n*_~`]/g,'').slice(0,70);
export default {name:'den',requiresStarter:true,description:'Show stored dragons and Colossi',async execute({sender,reply,prefix}){
 const p=(await readDatabase()).players?.[sender];if(!p)return reply('Register first with '+prefix+'register.');ensureCollection(p);
 const rider=clean(p.whatsappName||p.username||p.displayName||sender.split('@')[0]);
 const rows=p.den.map((id,index)=>{const collectionIndex=p.dragons.findIndex(x=>x.id===id);const d=p.dragons[collectionIndex];return d?'*'+(index+1)+'.* '+(d.isColossus||d.rarity==='Colossus'?'🌌 ':'🐉 ')+clean(d.species)+' Lv '+(d.level||1)+' *(Collection #'+(collectionIndex+1)+')*':null;}).filter(Boolean);
 return reply('🏡 *'+rider+'\'s Den*\n━━━━━━━━━━━━━━━━━━\n\n'+(rows.join('\n')||'*Your den is empty.*')+'\n\n━━━━━━━━━━━━━━━━━━\n📘 *Dragon details:* '+prefix+'pc <collection number>\n🔄 *Transfer to party:* '+prefix+'transfer <collection number> party\n\n_Numbering here is den position. Collection numbers in parentheses are used for commands._');
}};