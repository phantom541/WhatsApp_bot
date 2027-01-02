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

test('each Eye permanently grants +30% to all four linked Colossus stats and sets its element', () => {
  for (const eye of SEA_EYES) {
    const beast = { id: 'owned-' + eye.id, colossusId: eye.beastId, species: eye.beastName,
      hp: 100, maxHp: 100, attack: 100, defense: 100, speed: 100 };
    const player = { dragons: [beast], seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
    const result = grantSeaEye(player, eye.id);
    assert.equal(result.eyeBoost.element, eye.power);
    assert.equal(beast.maxHp, 130);
    assert.equal(beast.attack, 130);
    assert.equal(beast.defense, 130);
    assert.equal(beast.speed, 130);
    assert.equal(beast.element, eye.power);
    assert.equal(beast.eyeElement, eye.power);
    assert.equal(beast.combatType, ({Fire:'ember',Ice:'frost',Sand:'stone',Storm:'storm',Water:'tide',Shadows:'shadow',Stars:'cosmic'})[eye.power]);
    assert.equal(grantSeaEye(player, eye.id).error !== undefined, true);
    assert.equal(beast.attack, 130, 'repeated normalization cannot stack the Eye');
  }
});

test('a Creator-granted Eye applies when its linked Colossus is obtained later', () => {
  const player = { dragons: [], party: [], den: [], seaEyes: [], beastEarnedEyes: [], colossalBeastsDefeated: [] };
  grantSeaEye(player, 'blazz');
  const { awardColossus } = await import('../lib/colossi.js');
  awardColossus(player, { colossusId: 'death', species: 'Death the Wolf', hp: 3900, maxHp: 3900, attack: 430, defense: 340, speed: 440 });
  const beast = player.dragons[0];
  assert.equal(beast.maxHp, Math.round(3900 * 1.3));
  assert.equal(beast.attack, Math.round(430 * 1.3));
  assert.equal(beast.defense, Math.round(340 * 1.3));
  assert.equal(beast.speed, Math.round(440 * 1.3));
  assert.equal(beast.element, 'Fire');
  assert.equal(beast.combatType, 'ember');
});
