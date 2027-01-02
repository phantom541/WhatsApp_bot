import test from 'node:test';
import assert from 'node:assert/strict';
import {formatGuildList,formatGuildDirectory,guildCard,guildRows,guildPositionMarker} from '../commands/guild.js';
import {riderScore} from '../lib/rider-progression.js';

const database=()=>({players:{
 'a@s.whatsapp.net':{whatsappName:'Rider A',coins:500,bank:1000,dragons:[{},{}]},
 'b@s.whatsapp.net':{whatsappName:'Rider B',coins:100,bank:0,dragons:[{}]},
 'c@s.whatsapp.net':{whatsappName:'Rider C',coins:900,bank:0,dragons:[]}
},guilds:{
 night:{id:'night',name:'Night Watch',leader:'a@s.whatsapp.net',members:['a@s.whatsapp.net','b@s.whatsapp.net'],officers:['b@s.whatsapp.net'],createdAt:Date.now()},
 storm:{id:'storm',name:'Storm Riders',leader:'c@s.whatsapp.net',members:['c@s.whatsapp.net'],officers:[],createdAt:Date.now()}
},guildInvites:{}});
const rows=()=>[
 {guild:database().guilds.night,count:2,score:1200},
 {guild:database().guilds.storm,count:1,score:900}
];

test('guild rankings show guild names, scores and only the leader',()=>{
 const output=formatGuildList(database(),rows(),'!');
 assert.match(output,/🥇 \*Night Watch\*/);
 assert.match(output,/👥 2 members/);
 assert.match(output,/👑 Leader: Rider A/);
 assert.doesNotMatch(output,/Rider B/);
 assert.match(output,/🥈 \*Storm Riders\*/);
 assert.match(output,/👑 Leader: Rider C/);
});

test('guild directory lists only numbered guild names with an info hint',()=>{
 const output=formatGuildDirectory(database(),rows(),'!');
 assert.match(output,/01\. Night Watch/);
 assert.match(output,/02\. Storm Riders/);
 assert.doesNotMatch(output,/Rider A|Rider B|Rider C/);
 assert.doesNotMatch(output,/members|points/);
 assert.match(output,/guild info <number\|name>/);
});

test('guild info shows assets, member count and the full roster',()=>{
 const output=guildCard(database(),database().guilds.night);
 assert.match(output,/👥 Members: 2/);
 assert.match(output,/💰 Assets: 1,600 Berries/);
 assert.match(output,/🐉 Guild dragons: 3/);
 assert.match(output,/Rider A · Leader/);
 assert.match(output,/Rider B · Officer/);
});

test('guildRows ranks guilds by combined rider score',()=>{
 const db=database(),sorted=guildRows(db);
 assert.deepEqual(sorted.map(row=>row.guild.name),['Night Watch','Storm Riders']);
 const expected=Math.max(0,Number(riderScore(db.players['a@s.whatsapp.net']))||0)+Math.max(0,Number(riderScore(db.players['b@s.whatsapp.net']))||0);
 assert.equal(sorted[0].score,expected);
});

test('guild rankings use medals for the top three and numbered emoji below',()=>{
 assert.equal(guildPositionMarker(1),'🥇');
 assert.equal(guildPositionMarker(2),'🥈');
 assert.equal(guildPositionMarker(3),'🥉');
 assert.equal(guildPositionMarker(4),'4️⃣');
 assert.equal(guildPositionMarker(7),'7️⃣');
 assert.equal(guildPositionMarker(10),'🔟');
});
