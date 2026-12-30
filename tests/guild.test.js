import test from 'node:test';
import assert from 'node:assert/strict';
import {formatGuildList} from '../commands/guild.js';

test('guild rankings show guild names, scores and member names',()=>{
 const db={players:{
  'a@s.whatsapp.net':{whatsappName:'Rider A'},
  'b@s.whatsapp.net':{whatsappName:'Rider B'},
  'c@s.whatsapp.net':{whatsappName:'Rider C'}
 }};
 const rows=[
  {guild:{name:'Night Watch',members:['a@s.whatsapp.net','b@s.whatsapp.net']},count:2,score:1200},
  {guild:{name:'Storm Riders',members:['c@s.whatsapp.net']},count:1,score:900}
 ];
 const output=formatGuildList(db,rows,'!');
 assert.match(output,/🥇 \*Night Watch\*/);
 assert.match(output,/👥 2 members/);
 assert.match(output,/👤 Rider A, Rider B/);
 assert.match(output,/🥈 \*Storm Riders\*/);
 assert.match(output,/👤 Rider C/);
});
