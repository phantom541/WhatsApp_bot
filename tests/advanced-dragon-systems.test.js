import test from 'node:test';
import assert from 'node:assert/strict';
import {PERSONALITIES,PERSONALITY_ORDER,ensurePersonality,personalityKey,personalityOf,bondGainFor,personalityAccuracyBonus,personalitySurge,personalityLine} from '../lib/personality.js';
import {addBond} from '../lib/bond.js';
import {calculateAccuracy} from '../lib/battle-engine.js';
import {effectiveDragonStats} from '../lib/collection.js';
import {SOUL_FRAGMENTS,SOUL_FRAGMENT_IDS,CLASS_FRAGMENT_COUNT,awardSoulFragment,addSoulFragment,inheritSoulFragment,evolveSoulDragon,ensureSoulFragments,soulStatBonuses,soulMoveBonus,soulLine} from '../lib/soul.js';
import {CORRUPTION_THRESHOLD,PURIFY_ITEM,STABILIZE_ITEM,CORRUPTION_REGIONS,exposeDragon,purifyDragon,stabilizeDragon,embraceDragon,corruptionLine,corruptionModifiers} from '../lib/corruption.js';
import {FUSION_RECIPES,FUSION_COST,FUSION_MATERIAL,fusionRecipeFor,fuseDragons,fusionSpeciesInfo} from '../lib/fusion.js';
import {recordEncounterLoss,recordEncounterWin,startNemesisEncounter,resolveNemesisWin,ensureNemesis,nemesisLine,NEMESIS_COOLDOWN_MS} from '../lib/nemesis.js';
import {dragonSpeciesInfo,createStarter,describeDragon} from '../lib/dragons.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {searchDragonCatalog,ALL_DRAGON_SPECIES} from '../lib/dragons.js';

const dragon=(id='d1',extra={})=>({id,species:'Night Fury',dragonClass:'Strike',level:50,hp:200,maxHp:200,attack:100,defense:100,speed:100,bond:0,...extra});

test('personalities are deterministic, cover six traits and change stats',()=>{
 assert.equal(PERSONALITY_ORDER.length,6);
 assert.deepEqual([...PERSONALITY_ORDER].sort(),['ancient','cunning','fierce','guardian','loyal','wild']);
 const a=dragon('p1'),b=dragon('p2');
 assert.equal(personalityKey(a),personalityKey(a));
 assert.ok(Object.hasOwn(PERSONALITIES,personalityKey(a)));
 ensurePersonality(a);
 const raw=effectiveDragonStats({dragons:[a],party:['p1']},{...a,personality:undefined});
 const fierce={...a,personality:'fierce'};
 const p={dragons:[fierce],party:['p1']};
 assert.equal(effectiveDragonStats(p,fierce).attack,106);
 const guardian={...a,personality:'guardian'};
 assert.equal(effectiveDragonStats({dragons:[guardian],party:['p1']},guardian).defense,106);
 // Raw dragons without an assigned personality keep their old stats.
 assert.equal(raw.attack,100);
 assert.ok(personalityLine(a).includes(personalityOf(a).name));
});

test('Loyal personality speeds bond growth after Trusted, Cunning improves accuracy and Wild can surge',()=>{
 const loyal={...dragon('l1'),personality:'loyal',bond:0};
 assert.equal(bondGainFor(loyal,2),2);
 addBond(loyal,2);
 assert.equal(loyal.bond,2);
 loyal.bond=25;
 assert.equal(bondGainFor(loyal,2),3);
 addBond(loyal,2);
 assert.equal(loyal.bond,28);
 const cunning={...dragon('c1'),personality:'cunning'};
 assert.equal(personalityAccuracyBonus(cunning),7);
 const move={accuracy:90,power:10,type:'storm'};
 assert.equal(calculateAccuracy({speed:10,accuracyBonus:7},{speed:10},move),97);
 assert.equal(calculateAccuracy({speed:10},{speed:10},move),90);
 const wild={...dragon('w1'),personality:'wild'};
 assert.deepEqual(personalitySurge(wild),{chance:12,bonus:0.30});
});

test('created dragons receive a personality',()=>{
 const starter=createStarter('Night Terror');
 assert.ok(Object.hasOwn(PERSONALITIES,starter.personality));
 const captured=createCapturedDragon({species:'Gronckle',level:10});
 assert.ok(Object.hasOwn(PERSONALITIES,captured.personality));
});

test('soul fragments drop from milestones, awaken ancient traits and unlock secret evolution',()=>{
 const p={dragons:[],party:[]},target={...dragon('s1'),level:100,dragonClass:'Strike',species:'Night Fury'};
 const first=awardSoulFragment(p,target,{milestone:true,random:()=>50});
 assert.ok(first);
 assert.equal(first.fragment.id,'stormheart');
 assert.equal(awardSoulFragment(p,target,{milestone:true,random:()=>50}),null);
 // Codex already has stormheart from the milestone; complete the rest of the class fragments.
 for(const id of SOUL_FRAGMENT_IDS.filter(id=>!SOUL_FRAGMENTS[id].speciesExclusive))addSoulFragment(p,id,1);
 const state=ensureSoulFragments(p);
 assert.equal(state.codex.filter(id=>SOUL_FRAGMENT_IDS.includes(id)).length>=CLASS_FRAGMENT_COUNT,true);
 assert.equal(p.soulEvolutionUnlocked,true);
 const soulDragon=dragon('s2');
 const anyDragon=inheritSoulFragment(p,dragon('s3',{dragonClass:'Boulder'}),'stormheart');
 assert.equal(anyDragon.ok,true);
 const wrongSpecies=inheritSoulFragment(p,dragon('s4',{species:'Skrill'}),'furysoul');
 assert.ok(wrongSpecies.error.includes('species-exclusive'));
 addSoulFragment(p,'furysoul',1);
 const bound=inheritSoulFragment(p,soulDragon,'stormheart');
 assert.equal(bound.ok,true);
 assert.equal(bound.fragment.id,'stormheart');
 assert.ok(bound.trait.name);
 assert.equal(bound.ability.name,'Thunder Soul');
 addSoulFragment(p,'emberheart',1);addSoulFragment(p,'stoneheart',1);
 const second=inheritSoulFragment(p,soulDragon,'emberheart');
 assert.equal(second.ok,true);
 const third=inheritSoulFragment(p,soulDragon,'stoneheart');
 assert.equal(third.ancientAwakened,true);
 assert.ok(soulStatBonuses(soulDragon).attack>0);
 const pStats={dragons:[soulDragon],party:[soulDragon.id]};
 assert.ok(effectiveDragonStats(pStats,soulDragon).attack>100);
 assert.equal(soulMoveBonus(soulDragon,'stone'),0.12);
 assert.equal(soulMoveBonus(soulDragon,'storm'),0);
 const evolved=evolveSoulDragon(p,soulDragon);
 assert.equal(evolved.ok,true);
 assert.ok(soulDragon.soul.secret);
 assert.ok(soulLine(soulDragon).includes('Soulforged'));
 assert.ok(evolveSoulDragon(p,soulDragon).error);
});

test('corruption exposure creates mutations and purify/stabilize/embrace use rare materials',()=>{
 assert.equal(CORRUPTION_REGIONS.volcano>0,true);
 assert.equal(CORRUPTION_REGIONS.berk,undefined);
 const d=dragon('c1');
 const low=exposeDragon(d,20,{random:()=>0});
 assert.equal(low.corrupted,false);
 const high=exposeDragon(d,CORRUPTION_THRESHOLD,{random:()=>0});
 assert.equal(high.corrupted,true);
 assert.equal(high.stage,'corrupted');
 assert.equal(high.mutation.id,'voidscale');
 assert.ok(d.corruptionAbility);
 const p={dragons:[d],party:['c1'],inventory:[]};
 assert.ok(purifyDragon(p,d).error.includes('Purifying Dew'));
 assert.ok(embraceDragon(p,d).ok===true||d.corruptionStage==='embraced');
 // Reset and test each path separately.
 const purifyTarget=dragon('c2');exposeDragon(purifyTarget,CORRUPTION_THRESHOLD,{random:()=>0});
 const purifiedPlayer={inventory:[{id:PURIFY_ITEM,quantity:1}]};
 const purified=purifyDragon(purifiedPlayer,purifyTarget);
 assert.equal(purified.ok,true);
 assert.equal(purifyTarget.corruptionStage,'purified');
 assert.equal(purifyTarget.corruption,0);
 assert.equal(purifiedPlayer.inventory.length,0);
 const stabilizeTarget=dragon('c3');exposeDragon(stabilizeTarget,CORRUPTION_THRESHOLD,{random:()=>0});
 const stabilizePlayer={inventory:[{id:STABILIZE_ITEM,quantity:1}]};
 const stabilized=stabilizeDragon(stabilizePlayer,stabilizeTarget);
 assert.equal(stabilized.ok,true);
 assert.equal(stabilizeTarget.corruptionStage,'stabilized');
 assert.equal(stabilizePlayer.inventory.length,0);
 assert.ok(corruptionModifiers(stabilizeTarget).attack>0);
 const embraceTarget=dragon('c4');exposeDragon(embraceTarget,CORRUPTION_THRESHOLD,{random:()=>0});
 assert.equal(embraceDragon({},embraceTarget).ok,true);
 assert.equal(embraceTarget.corruptionStage,'embraced');
 assert.equal(corruptionModifiers(embraceTarget).backlashChance>0,true);
 assert.ok(corruptionLine(embraceTarget).includes('Embraced'));
 const corruptedStats=effectiveDragonStats({dragons:[embraceTarget],party:['c4']},embraceTarget);
 assert.ok(corruptedStats.attack>=130);
});

test('fusion creates unique species, preserves parents and costs Berries plus a Fusion Core',()=>{
 assert.ok(FUSION_RECIPES.length>=3);
 const a=dragon('f1',{species:'Monstrous Nightmare',dragonClass:'Stoker',combatType:'ember',level:50,bond:30});
 const b=dragon('f2',{species:'Skrill',dragonClass:'Strike',combatType:'storm',level:50,bond:30});
 assert.equal(fusionRecipeFor(a,b).species,'Stormfire Dragon');
 const p={dragons:[a,b],party:['f1','f2'],den:[],coins:10000,inventory:[{id:FUSION_MATERIAL,quantity:1}]};
 const result=fuseDragons(p,1,2,1000);
 assert.equal(result.error,undefined);
 assert.equal(result.species,'Stormfire Dragon');
 assert.equal(result.destination,'party');
 assert.equal(p.coins,10000-FUSION_COST);
 assert.equal(p.inventory.length,0);
 assert.equal(p.dragons.length,3);
 assert.ok(p.dragons.includes(a)&&p.dragons.includes(b),'both parents are preserved');
 const fused=p.dragons.find(d=>d.id===result.dragon.id);
 assert.equal(fused.fused,true);
 assert.equal(fused.rarity,'Mythic');
 assert.equal(fused.moves.length,4);
 assert.ok(Object.hasOwn(PERSONALITIES,fused.personality));
 assert.equal(dragonSpeciesInfo('Stormfire Dragon').origin,'Fusion');
 assert.equal(fusionSpeciesInfo('stormfire-dragon').species,'Stormfire Dragon');
 assert.ok(searchDragonCatalog('Stormfire Dragon').some(d=>d.species==='Stormfire Dragon'));
 assert.ok(!ALL_DRAGON_SPECIES.some(d=>d.species==='Stormfire Dragon'));
 assert.ok(fuseDragons(p,1,2,2000).error.includes('rest'));
 const poor={dragons:[a,b],party:['f1','f2'],den:[],coins:10000,inventory:[]};
 assert.ok(fuseDragons(poor,1,2,1).error.includes('Fusion Core'));
});

test('nemesis remembers losses, grows stronger and can be hunted and defeated',()=>{
 const p={dragons:[dragon('n1')],party:['n1']};
 const enemy={species:'Skrill',dragonClass:'Strike',combatType:'storm',level:20,hp:300,maxHp:300,attack:40,defense:20,speed:50,region:'storm'};
 const born=recordEncounterLoss(p,enemy,{random:()=>0});
 assert.equal(born.created,true);
 assert.equal(p.nemesis.species,'Skrill');
 assert.equal(p.nemesis.victories,1);
 const afterLoss=recordEncounterLoss(p,enemy,{random:()=>0});
 assert.equal(afterLoss.updated,true);
 assert.equal(p.nemesis.victories,2);
 assert.ok(p.nemesis.level>20);
 const hunt=startNemesisEncounter(p,1000);
 assert.equal(hunt.ok,true);
 assert.equal(p.activeEncounter.isNemesis,true);
 assert.equal(p.activeEncounter.nemesisId,p.nemesis.id);
 assert.ok(startNemesisEncounter(p,2000).error.includes('current encounter'));
 const encounter=p.activeEncounter;
 const firstWin=resolveNemesisWin(p,{random:()=>99});
 assert.equal(firstWin.outcome,'escaped');
 assert.ok(p.nemesis,'nemesis escapes after first defeat');
 assert.equal(encounter.isNemesis,true);
 const secondHunt=startNemesisEncounter(p,1000+NEMESIS_COOLDOWN_MS+1);
 assert.equal(secondHunt.ok,true);
 const finalWin=resolveNemesisWin(p,{random:()=>99});
 assert.equal(finalWin.outcome,'vanquished');
 assert.equal(ensureNemesis(p),null);
 assert.ok(nemesisLine(p).includes('none'));
});

test('a defeated wild dragon can return as a Nemesis and inactive dragons stay unaffected',()=>{
 const p={};
 const enemy={species:'Gronckle',dragonClass:'Boulder',combatType:'stone',level:25,hp:200,maxHp:200,attack:30,defense:40,speed:10};
 assert.equal(recordEncounterWin(p,enemy,{random:()=>99}),null);
 assert.equal(p.nemesis,undefined);
 const returned=recordEncounterWin(p,enemy,{random:()=>0,chance:15});
 assert.equal(returned.created,true);
 assert.equal(p.nemesis.species,'Gronckle');
 assert.equal(p.nemesis.victories,0);
 const plain=dragon('plain');
 assert.ok(describeDragon(plain).includes('Personality:'));
});
