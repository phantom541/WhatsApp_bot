import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL_DRAGON_SPECIES,DRAGON_CLASSES,ALPHA_DRAGON_CLASS,dragonSpeciesInfo} from '../lib/dragons.js';
import {REGIONS,CLASS_REGIONS,speciesRegion,generateWild} from '../lib/regions.js';
import {SLOT_WIN_CHANCE,rollGrid} from '../commands/slot.js';
import {COLOSSUS_MOVES} from '../lib/colossus-moves.js';

test('seven standard classes map one-to-one to seven regions and Alpha has no region',()=>{
 assert.equal(Object.keys(REGIONS).length,7);
 assert.equal(Object.keys(DRAGON_CLASSES).length,7);
 assert.equal(ALPHA_DRAGON_CLASS.label,'Alpha');
 assert.equal(Object.keys(CLASS_REGIONS).length,7);
 const assigned=Object.values(CLASS_REGIONS);
 assert.equal(new Set(assigned).size,7);
 assert.deepEqual([...assigned].sort(),Object.keys(REGIONS).sort());
 for(const [classKey,regionKey] of Object.entries(CLASS_REGIONS)){
  assert.deepEqual(REGIONS[regionKey].classes,[classKey]);
  const sample=ALL_DRAGON_SPECIES.find(d=>d.dragonClass===classKey&&!d.classes?.includes('alpha'));
  assert.ok(sample,classKey);
  assert.equal(speciesRegion(sample),regionKey);
 }
 const alpha=ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes('alpha'));
 assert.ok(alpha.length>=3);
 for(const d of alpha)assert.equal(speciesRegion(d),null,d.species);
});

test('wild encounters only use the region class or Alpha across every region',()=>{
 let alphaSeen=0;
 for(const region of Object.keys(REGIONS))for(let i=0;i<180;i++){
  const wild=generateWild(region,0,i%2===0,()=>1),species=dragonSpeciesInfo(wild.species);
  assert.ok(species,wild.species);
  assert.equal(wild.region,region);
  if(species.classes?.includes('alpha'))alphaSeen++;
  else assert.ok(REGIONS[region].classes.includes(species.dragonClass),region+': '+wild.species);
 }
 assert.ok(alphaSeen>0,'Alpha-class dragons should be able to appear in wild encounters');
});

test('all class rosters and Alpha species are present in the searchable species catalog',()=>{
 for(const info of Object.values(DRAGON_CLASSES))for(const name of info.species)assert.ok(dragonSpeciesInfo(name),name);
 for(const d of ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes('alpha')&&!d.evolutionStage))assert.ok(dragonSpeciesInfo(d.species),d.species);
});

test('slot win chance is 60% and rollGrid rejects non-winning spins',()=>{
 assert.equal(SLOT_WIN_CHANCE,60);
 let wins=0;
 const spins=400;
 for(let i=0;i<spins;i++)if(rollGrid().wins.length)wins++;
 assert.ok(wins>=200&&wins<=280,'observed '+wins+' wins in '+spins+' spins');
});

test('lowest Colossus move max PP is 5',()=>{
 for(const moves of Object.values(COLOSSUS_MOVES)){
  assert.ok(moves.every(move=>move.maxPP>=5));
  assert.equal(Math.min(...moves.map(move=>move.maxPP)),5);
 }
});
