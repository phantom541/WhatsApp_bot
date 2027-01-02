import test from 'node:test';
import assert from 'node:assert/strict';
import {COMMAND_COOLDOWNS} from '../handlers/commands.js';

test('ordinary game and media commands have no global cooldown',()=>{
  assert.deepEqual(COMMAND_COOLDOWNS,{slot:10_000});
  for(const command of ['hunt','spawn','heal','rest','trivia','play','dl','sticker','battle','battlefight','swap']){
    assert.equal(COMMAND_COOLDOWNS[command],undefined,command+' must not have a global cooldown');
  }
});
