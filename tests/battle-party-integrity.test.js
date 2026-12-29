import test from 'node:test';
import assert from 'node:assert/strict';
import {activeDragon,setBattleLead,hasHealthyPartyMember} from '../lib/collection.js';
import {enemyTurn,useMove} from '../lib/combat.js';
import {createColossus} from '../lib/colossi.js';
import {colossusMoves,isColossusEntity} from '../lib/colossus-moves.js';
import {ensureMoves} from '../lib/moves.js';

const dragon=(id,species='Timberjack',hp=120)=>({id,species,hp,maxHp:120,attack:35,defense:5,speed:20,level:20,moves:[]});

test('party slot one always becomes the lead when a new battle starts',()=>{
 const lead=dragon('timberjack','Timberjack'),beast=createColossus(0);
 const p={dragons:[lead,beast],party:[lead.id,beast.id],activeDragonId:beast.id};
 assert.equal(setBattleLead(p),lead);
 assert.equal(activeDragon(p),lead);
 assert.equal(p.activeDragonId,lead.id);
});

test('a fainted active member is not silently replaced by another party slot',()=>{
 const lead=dragon('lead','Timberjack',0),reserve=createColossus(0);
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id],activeDragonId:lead.id,activeEncounter:{id:'wild'}};
 assert.equal(activeDragon(p),null);
 assert.equal(hasHealthyPartyMember(p),true);
});

test('enemy turns persist actual HP loss and require an explicit replacement',()=>{
 const lead=dragon('lead','Timberjack',1),reserve=createColossus(0);
 const p={dragons:[lead,reserve],party:[lead.id,reserve.id],activeDragonId:lead.id,activeEncounter:{id:'wild'}};
 const result=enemyTurn(p,{species:'Training Brute',level:100,hp:1000,maxHp:1000,attack:1000,defense:0,speed:1000});
 assert.equal(lead.hp,0);
 assert.equal(result.dragonHp,0);
 assert.equal(result.needsSwitch,true);
 assert.equal(result.lost,undefined);
 assert.equal(activeDragon(p),null);
});

test('legacy Colossus records without colossusId still receive six canonical moves',()=>{
 const beast=createColossus(0);
 const legacy={...beast,colossusId:undefined,isColossus:undefined,rarity:'Colossus'};
 assert.equal(isColossusEntity(legacy),true);
 assert.equal(colossusMoves(legacy).length,6);
 ensureMoves(legacy);
 assert.equal(legacy.moves.length,6);
 const p={dragons:[legacy],party:[legacy.id],activeDragonId:legacy.id,activeEncounter:{species:'Training Target',level:1,hp:99999,maxHp:99999,attack:1,defense:1,speed:1}};
 const result=useMove(p,6);
 assert.equal(result.error,undefined);
 assert.equal(result.move,colossusMoves(legacy)[5].name);
});
