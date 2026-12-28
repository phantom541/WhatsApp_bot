import test from 'node:test';
import assert from 'node:assert/strict';
import { captureChance } from '../lib/capture.js';

test('Master Net guarantees capture regardless of dragon level', () => {
  for (const level of [1, 20, 44, 75, 100]) {
    assert.equal(captureChance({ level, captureTool: 'masternet' }), 100);
  }
});

test('other capture supplies remain chance-based', () => {
  assert.ok(captureChance({ level: 44, captureTool: 'strongnet' }) < 100);
});
