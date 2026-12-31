// Pure genome and mutation helpers. No imports, so any system can use them safely.
export const GENOME_GENES=Object.freeze(['attack','defense','speed']);
export const GENE_MIN=-5,GENE_MAX=5;
export const MUTATIONS=Object.freeze({
 emberblood:{id:'emberblood',name:'Emberblood',icon:'🔥',description:'+6% attack',bonuses:{attack:0.06}},
 ironhide:{id:'ironhide',name:'Ironhide',icon:'🛡️',description:'+6% defense',bonuses:{defense:0.06}},
 stormwing:{id:'stormwing',name:'Stormwing',icon:'⚡',description:'+6% speed',bonuses:{speed:0.06}},
 prismscale:{id:'prismscale',name:'Prismscale',icon:'💎',description:'+3% attack, defense and speed',bonuses:{attack:0.03,defense:0.03,speed:0.03}},
 twinheart:{id:'twinheart',name:'Twinheart',icon:'💞',description:'+4% attack and speed',bonuses:{attack:0.04,speed:0.04}}
});
const clampGene=value=>Math.max(GENE_MIN,Math.min(GENE_MAX,Math.round(Number(value)||0)));

function seedGenome(seed){
 let hash=2166136261;
 for(const ch of String(seed))hash=(Math.imul(hash^ch.charCodeAt(0),16777619))>>>0;
 const genome={};
 for(const gene of GENOME_GENES){
  hash=(Math.imul(hash,1103515245)+12345)>>>0;
  genome[gene]=clampGene((hash%11)-5);
 }
 return genome;
}

export function ensureGenome(dragon){
 if(!dragon||typeof dragon!=='object')return null;
 const source=dragon.genome&&typeof dragon.genome==='object'&&!Array.isArray(dragon.genome)?dragon.genome:null;
 if(source&&GENOME_GENES.every(gene=>Number.isFinite(Number(source[gene])))){
  const genome={};
  for(const gene of GENOME_GENES)genome[gene]=clampGene(source[gene]);
  dragon.genome=genome;
  return genome;
 }
 dragon.genome=seedGenome(String(dragon.species||'')+'|'+String(dragon.id||''));
 return dragon.genome;
}

export function genomeLine(dragon){
 const genome=ensureGenome(dragon);
 if(!genome)return '';
 const part=gene=>gene.toUpperCase().slice(0,3)+' '+(genome[gene]>=0?'+':'')+genome[gene];
 return '🧬 Genome: '+GENOME_GENES.map(part).join(' • ');
}

export function mutationOf(dragon){
 const id=typeof dragon?.mutation==='string'?dragon.mutation:dragon?.mutation?.id;
 return id&&Object.hasOwn(MUTATIONS,id)?MUTATIONS[id]:null;
}

export function mutationBonuses(dragon){
 const mutation=mutationOf(dragon);
 return mutation?{...mutation.bonuses}:{};
}

export function mutationLine(dragon){
 const mutation=mutationOf(dragon);
 return mutation?mutation.icon+' Mutation: '+mutation.name+' ('+mutation.description+')':'';
}
