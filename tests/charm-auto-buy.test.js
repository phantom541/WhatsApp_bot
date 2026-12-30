import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir=await mkdtemp(join(tmpdir(),'dragon-bot-charm-'));
process.env.DB_PATH=join(dir,'state.json');

const {updateDatabase,readDatabase}=await import('../lib/database.js');
const {effectiveDragonStats}=await import('../lib/collection.js');
const buy=(await import('../commands/buy.js')).default;
const rest=(await import('../commands/rest.js')).default;
const heal=(await import('../commands/heal.js')).default;

const sender='charm@s.whatsapp.net';
let replyText='';
const run=async(command,args=[])=>{
 replyText='';
 await command.execute({sender,prefix:'!',args,message:{key:{remoteJid:sender}},reply:async text=>{replyText=text;}});
 return replyText;
};

test('buying a charm applies it automatically and it can be bought again',async()=>{
 await updateDatabase(db=>{
  const lead={id:'lead',species:'Night Fury',dragonClass:'Strike',level:20,hp:10,maxHp:100,attack:100,defense:50,speed:20};
  const denDragon={id:'den',species:'Gronckle',dragonClass:'Boulder',level:20,hp:1,maxHp:200,attack:10,defense:10,speed:5};
  db.players[sender]={coins:6_100_000,inventory:[],dragons:[lead,denDragon],party:['lead'],den:['den']};
 });
 let text=await run(buy,['powercharm']);
 assert.match(text,/CHARM ACTIVATED AUTOMATICALLY/);
 assert.match(text,/Affected Dragon/);
 assert.match(text,/Attack: 100 → 130/);
 const db=await readDatabase();
 const p=db.players[sender];
 assert.equal(p.coins,3_100_000);
 assert.equal(p.charms.powercharm,1);
 assert.equal(p.inventory.length,0);
 assert.equal(effectiveDragonStats(p,p.dragons[0]).attack,130);
 // Buy another charm: it stacks and applies right away.
 text=await run(buy,['powercharm']);
 assert.match(text,/Total \+60%/);
 assert.match(text,/Attack: 100 → 160/);
 const after=await readDatabase();
 assert.equal(after.players[sender].charms.powercharm,2);
 assert.equal(effectiveDragonStats(after.players[sender],after.players[sender].dragons[0]).attack,160);
});

test('rest and heal only restore party dragons and never den dragons',async()=>{
 await updateDatabase(db=>{
  db.players[sender].dragons[0].hp=1;
  db.players[sender].dragons[1].hp=1;
 });
 const restText=await run(rest);
 assert.match(restText,/Den dragons are not included/);
 let p=(await readDatabase()).players[sender];
 assert.equal(p.dragons[0].hp,p.dragons[0].maxHp);
 assert.equal(p.dragons[1].hp,1,'den dragon must not be healed by rest');
 await updateDatabase(db=>{db.players[sender].dragons[0].hp=1;db.players[sender].dragons[1].hp=1;});
 const healText=await run(heal);
 assert.match(healText,/Den dragons are not included/);
 p=(await readDatabase()).players[sender];
 assert.equal(p.dragons[0].hp,p.dragons[0].maxHp);
 assert.equal(p.dragons[1].hp,1,'den dragon must not be healed by heal');
});

test('cleanup charm test',async()=>{await rm(dir,{recursive:true,force:true});});
