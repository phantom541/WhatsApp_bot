import test from 'node:test';
import assert from 'node:assert/strict';
import {targetFromMessage,targetPlayer} from '../lib/admin.js';

test('player targeting resolves a tagged WhatsApp participant and removes the mention argument',()=>{
 const message={message:{extendedTextMessage:{text:'!resetplayer @123 dragons',contextInfo:{mentionedJid:['12345@s.whatsapp.net']}}}};
 assert.deepEqual(targetFromMessage(message,['@12345','dragons']),{
  target:'12345@s.whatsapp.net',args:['dragons'],fromContext:true
 });
});

test('player targeting resolves a replied-to participant and preserves command arguments',()=>{
 const message={message:{extendedTextMessage:{text:'!resetplayer all',contextInfo:{participant:'26712345678@s.whatsapp.net',quotedMessage:{conversation:'player message'}}}}};
 assert.deepEqual(targetFromMessage(message,['all']),{
  target:'26712345678@s.whatsapp.net',args:['all'],fromContext:true
 });
});

test('player targeting unwraps ephemeral replies and prefers the participant phone JID',()=>{
 const message={message:{ephemeralMessage:{message:{extendedTextMessage:{text:'!staffheal',contextInfo:{participantPn:'26712345678@s.whatsapp.net',participant:'abc123@lid',quotedMessage:{conversation:'hello'}}}}}}};
 assert.deepEqual(targetFromMessage(message,[]),{
  target:'26712345678@s.whatsapp.net',args:[],fromContext:true
 });
});

test('targetPlayer resolves an exact WhatsApp JID without asking for a phone number',()=>{
 const player={playerId:'RIDER-1',phoneNumber:'26712345678'};
 const db={players:{'26712345678@s.whatsapp.net':player}};
 assert.deepEqual(targetPlayer(db,'26712345678@s.whatsapp.net'),{
  jid:'26712345678@s.whatsapp.net',player
 });
});
