import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir=await mkdtemp(join(tmpdir(),'dragon-bot-staff-'));
process.env.DB_PATH=join(dir,'state.json');
process.env.BOT_OWNER_NUMBERS='26775949123';

const {updateDatabase,readDatabase}=await import('../lib/database.js');
const {roleOf}=await import('../lib/roles.js');
const {config}=await import('../config.js');
config.prefix='!';
const {handleMessage}=await import('../handlers/commands.js');
const staff=(await import('../commands/staff.js')).default;
const addmod=(await import('../commands/addmod.js')).default;
const grant=(await import('../commands/grant.js')).default;
const ban=(await import('../commands/ban.js')).default;
const unban=(await import('../commands/unban.js')).default;
const botmode=(await import('../commands/botmode.js')).default;
const spawn=(await import('../commands/spawn.js')).default;
const grantitem=(await import('../commands/grantitem.js')).default;
const daily=(await import('../commands/daily.js')).default;

const creator='26775949123',mod='26770000002',player='26770000003',officer='26770000004';
const jid=n=>n+'@s.whatsapp.net';
let replyText='';
const execute=async(command,phone,args=[],sender=jid(phone))=>{
 replyText='';
 await command.execute({phone,args,sender,prefix:'!',reply:async text=>{replyText=text;}});
 return replyText;
};
const mockMessage=(n,text)=>({key:{remoteJid:jid(n)},message:{conversation:text},pushName:'Test Rider'});
const messages=[];
const sock={sendMessage:async(_,{text})=>{messages.push(text);}};

test('setup test riders',async()=>{
 await updateDatabase(db=>{
  for(const n of [creator,mod,player,officer])db.players[jid(n)]={phoneNumber:n,whatsappName:'Test Rider',playerId:'Test_Rider#'+n.slice(-4),coins:n===mod?300010:10,level:1,xp:0,inventory:[],dragons:n===player?[{id:'test-dragon',species:'Skrill',level:1,hp:20,maxHp:20}]:[],party:n===player?['test-dragon']:[]};
 });
 const db=await readDatabase();
 assert.equal(roleOf(db,creator),'creator');
 assert.equal(roleOf(db,mod),'player');
});
test('Creator appoints Officers and Mods; Mods cannot appoint Owners',async()=>{
 assert.match(await execute(staff,creator,['add','mod',mod]),/assigned/);
 assert.equal(roleOf(await readDatabase(),mod),'mod');
 assert.match(await execute(staff,creator,['add','officer',officer]),/assigned/);
 assert.equal(roleOf(await readDatabase(),officer),'officer');
 assert.match(await execute(staff,mod,['add','owner',player]),/permissions required/);
});
test('Mods can grant coins and items',async()=>{
 assert.match(await execute(grant,mod,[player,'500']),/Granted/);
 assert.equal((await readDatabase()).players[jid(player)].coins,510);
 assert.match(await execute(grant,mod,['me','100']),/Granted/);
 assert.match(await execute(grantitem,mod,[player,'potion','2']),/Granted/);
 const granted=(await readDatabase()).players[jid(player)].inventory;
 assert.equal(granted.length,1);
 assert.equal(granted[0].quantity,2);
});
test('timed bans enforce hierarchy and can be lifted',async()=>{
 assert.match(await execute(ban,mod,[creator,'test','7d']),/equal or higher staff authority/);
 assert.match(await execute(ban,mod,[player,'test','7d']),/Timed bot ban issued/);
 const db=await readDatabase();
 assert.ok(Date.parse(db.botBans[player].expiresAt)>Date.now());
 await handleMessage(sock,mockMessage(player,'!profile'));
 assert.match(messages.at(-1),/banned/);
 assert.match(await execute(unban,mod,[player]),/Ban lifted/);
});
test('Officer manages senior staff and Creator override resets the third-ban lock',async()=>{
 for(let strike=1;strike<=3;strike++){
  const response=await execute(ban,officer,[mod,'staff misconduct','7d']);
  assert.match(response,/Timed bot ban issued/);
  if(strike<3)assert.match(await execute(unban,officer,[mod]),/Ban lifted/);
 }
 let db=await readDatabase();
 assert.equal(roleOf(db,mod),'player');
 assert.equal(db.staffDiscipline[mod].banCount,3);
 assert.ok(Date.parse(db.staffDiscipline[mod].promotionLockedUntil)>Date.now());
 assert.match(await execute(addmod,officer,[mod]),/Promotion restricted/);
 assert.match(await execute(addmod,creator,[mod,'banwitheld','override']),/Creator override complete/);
 db=await readDatabase();
 assert.equal(roleOf(db,mod),'mod');
 assert.equal(db.staffDiscipline[mod].banCount,0);
 assert.equal(db.staffDiscipline[mod].promotionLockedUntil,undefined);
 assert.equal(db.botBans[mod],undefined);
});
test('bot pauses player commands, staff can turn it on',async()=>{
 assert.match(await execute(botmode,mod,['off']),/OFF/);
 await handleMessage(sock,mockMessage(player,'!profile'));
 assert.match(messages.at(-1),/paused/);
 assert.match(await execute(botmode,mod,['on']),/ON/);
});
test('staff can choose a dragon and claim daily rewards',async()=>{
 assert.match(await execute(spawn,mod,['skrill']),/Skrill/);
 const afterSpawn=(await readDatabase()).players[jid(mod)];
 assert.equal(afterSpawn.activeEncounter.species,'Skrill');
 assert.equal(afterSpawn.coins,250110,'50,000 spawn fee must come from pouch after the 100 Berries grant');
 assert.match(await execute(spawn,player,['skrill']),/Not enough Berries in your pouch/);
 const lowBalancePlayer=(await readDatabase()).players[jid(player)];
 assert.equal(lowBalancePlayer.coins,510,'failed spawn must not deduct coins');
 assert.equal(lowBalancePlayer.activeEncounter,undefined);
 assert.match(await execute(daily,mod,[],jid(mod)),/\+1/);
 assert.match(await execute(daily,mod,[],jid(mod)),/Already claimed/);
});
test('cleanup',async()=>{await rm(dir,{recursive:true,force:true});});
