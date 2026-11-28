import {readDatabase} from '../lib/database.js';
import {ensureCollection} from '../lib/collection.js';
import {ensureMoves} from '../lib/moves.js';

const clean = value => String(value ?? 'Unknown').replace(/[\r\n*_~`]/g, '').slice(0, 100);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

function dragonState(dragon) {
  const hp = number(dragon.hp);
  const maxHp = Math.max(1, number(dragon.maxHp, hp || 1));
  if (hp <= 0) return 'Down';
  if (hp / maxHp <= 0.25) return 'Critical';
  if (hp / maxHp <= 0.5) return 'Wounded';
  return 'Fine';
}

function profile(dragon, slot) {
  ensureMoves(dragon);
  const hp = number(dragon.hp);
  const maxHp = Math.max(1, number(dragon.maxHp, hp || 1));
  const lines = [
    '🐉 *COCO | DRAGON PROFILE*',
    '━━━━━━━━━━━━━━━━',
    '*Name:* ' + clean(dragon.species),
    '*Dragon Class:* ' + clean(dragon.dragonClass || dragon.element),
    dragon.combatType ? '*Combat Type:* ' + clean(dragon.combatType) : '',
    dragon.rarity ? '*Rarity:* ' + clean(dragon.rarity) : '',
    dragon.evolutionStage ? '*Evolution:* ' + clean(dragon.evolutionStage) : '',
    '*Level:* ' + number(dragon.level, 1),
    '*XP:* ' + number(dragon.xp),
    '*State:* ' + dragonState(dragon),
    '*HP:* ' + hp + ' / ' + maxHp,
    dragon.attack != null ? '*Attack:* ' + number(dragon.attack) : '',
    dragon.defense != null ? '*Defense:* ' + number(dragon.defense) : '',
    dragon.speed != null ? '*Speed:* ' + number(dragon.speed) : '',
    dragon.ability ? '*Ability:* ' + clean(dragon.ability) : '',
    '*Moves:* ' + (dragon.moves.length ? dragon.moves.map(move => clean(move.name || move)).join(', ') : 'None recorded'),
    '━━━━━━━━━━━━━━━━',
    '*Collection Slot:* ' + slot
  ].filter(Boolean);
  return lines.join('\n');
}

export default {
  name: 'pc',
  description: 'View a dragon profile by collection slot',
  async execute({sender, reply, prefix, args = []}) {
    const requested = String(args[0] ?? '').trim();
    if (!/^\d+$/.test(requested) || Number(requested) < 1) {
      return reply('Usage: ' + prefix + 'pc <collection slot>\nExample: ' + prefix + 'pc 100');
    }

    const db = await readDatabase();
    const player = db.players?.[sender];
    if (!player) return reply('Register first with ' + prefix + 'register.');
    ensureCollection(player);

    const slot = Number(requested);
    const dragon = player.dragons[slot - 1];
    if (!dragon) {
      return reply('You do not have a dragon in collection slot ' + slot + '. Your collection has ' + player.dragons.length + ' dragon(s).');
    }

    return reply(profile(dragon, slot));
  }
};
