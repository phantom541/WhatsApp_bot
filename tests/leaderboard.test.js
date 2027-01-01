import test from 'node:test';
import assert from 'node:assert/strict';
import {leaderboardPositionMarker} from '../commands/leaderboard.js';
test('leaderboard podium uses medals and remaining positions use number emojis',()=>{
 assert.equal(leaderboardPositionMarker(1),'🥇');
 assert.equal(leaderboardPositionMarker(2),'🥈');
 assert.equal(leaderboardPositionMarker(3),'🥉');
 assert.equal(leaderboardPositionMarker(4),'4️⃣');
 assert.equal(leaderboardPositionMarker(7),'7️⃣');
 assert.equal(leaderboardPositionMarker(10),'🔟');
});
