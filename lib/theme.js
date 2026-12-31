import {typeIcon} from './move-descriptions.js';
import {MOVE_TYPES} from './move-types.js';

// Shared dragon-themed message styling used by player-facing commands.
export const CLEAN=s=>String(s??'').replace(/[\u0000-\u001F*_~`]/g,'').trim();
export const safe=s=>CLEAN(s)||'Unknown';

export function bar(value,max,width=10){
 const n=Math.max(0,Math.min(width,Math.round((Number(value)||0)/Math.max(1,Number(max)||1)*width)));
 return '▰'.repeat(n)+'▱'.repeat(width-n);
}

export function card(title,lines,footer){
 const body=(lines||[]).filter(x=>x!==undefined&&x!==null&&x!=='');
 const parts=['╭━━━『 🐉 '+title+' 』━━━╮',...body.map(line=>String(line).split('\n').map(l=>'┃ '+l).join('\n')),'╰━━━━━━━━━━━━━━━━━━━╯'];
 if(footer)parts.push(String(footer));
 return parts.join('\n');
}

export function moveCard(move,index,prefix){
 const icon=typeIcon(move?.type);
 const pp=Number.isFinite(Number(move?.pp))?move.pp:(move?.maxPP??'∞');
 const maxPP=move?.maxPP??'∞';
 const type=String(move?.element||move?.type||'mystery');
 const typeLabel=MOVE_TYPES[type]?.label||type.charAt(0).toUpperCase()+type.slice(1);
 const status=move?.status===true||Number(move?.accuracy)===0;
 return [
  '╭─『 #'+index+' 』',
  '│ 🐉 Move: '+safe(move?.name),
  '│ 🔋 PP: '+pp+' / '+maxPP,
  '│ ⚡ Type: '+icon+' '+typeLabel,
  '│ 💥 Power: '+(Number(move?.power)||0)+(status?' (status move)':''),
  '│ 🎯 Accuracy: '+(Number(move?.accuracy)===0?'Always lands':(move?.accuracy+'%')),
  '│ 📜 Description: '+safe(move?.description||'A dragon technique waiting to be tested.'),
  '│ ➤ Use *'+prefix+'battle fight '+index+'* to use this move.',
  '╰─────────'
 ].join('\n');
}

export function titleCase(value){return String(value||'').replace(/(^|\s)\S/g,ch=>ch.toUpperCase())}
