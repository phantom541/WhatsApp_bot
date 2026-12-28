import test from 'node:test';
import assert from 'node:assert/strict';
import { SEA_EYES, grantSeaEye, recordColossusDefeat } from '../lib/sea-eyes.js';

test('Creator-granted Eye does not block the linked Colossus from awarding its Eye', () => {
  const player = { seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
  assert.equal(grantSeaEye(player, 'blazz').eye.id, 'blazz');

  const result = recordColossusDefeat(player, { colossusId: 'orchestra' });
  assert.equal(result.awarded.length, 1);
  assert.equal(result.awarded[0].id, 'sino');
  assert.deepEqual(new Set(player.seaEyes), new Set(['blazz', 'sino']));
});

test('each Colossus awards only its own linked Eye, regardless of defeat order', () => {
  const player = { seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
  const first = recordColossusDefeat(player, { colossusId: 'wethermon' });
  const second = recordColossusDefeat(player, { colossusId: 'death' });

  assert.equal(first.awarded[0].id, 'zite');
  assert.equal(second.awarded[0].id, 'blazz');
  assert.deepEqual(new Set(player.seaEyes), new Set(['blazz', 'zite']));
});

test('duplicate Colossus defeat cannot award duplicate Eyes', () => {
  const player = { seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
  const first = recordColossusDefeat(player, { colossusId: 'orchestra' });
  const duplicate = recordColossusDefeat(player, { colossusId: 'orchestra' });

  assert.equal(first.awarded.length, 1);
  assert.equal(first.awarded[0].id, 'sino');
  assert.equal(duplicate.newDefeat, false);
  assert.equal(duplicate.awarded.length, 0);
});

test('seven linked Colossi complete the Seven Eyes collection without duplicates', () => {
  const player = { seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
  for (const eye of [...SEA_EYES].reverse()) {
    recordColossusDefeat(player, { colossusId: eye.beastId });
  }

  assert.equal(player.colossalBeastsDefeated.length, 7);
  assert.equal(player.seaEyes.length, 7);
  assert.equal(new Set(player.seaEyes).size, 7);
  assert.deepEqual(new Set(player.seaEyes), new Set(SEA_EYES.map(eye => eye.id)));
});

test('legacy defeat records map by known Colossus ID rather than defeat count', () => {
  const player = { seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: ['lycagon'] };
  recordColossusDefeat(player, { colossusId: 'death' });
  assert.deepEqual(new Set(player.seaEyes), new Set(['vapir', 'blazz']));
});
