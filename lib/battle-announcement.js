import {randomInt} from 'node:crypto';
import {ensureMoves} from './moves.js';
import {dragonProfile} from './dragon-combat-profile.js';
import {CLEAN} from './theme.js';

const clean = value => String(value || 'Dragon Rider').replace(/[\r\n*_~`]/g, '').slice(0, 40);
const tag = jid => jid === 'wild' ? 'Wild Dragon' : '@' + String(jid || '').split('@')[0].split(':')[0];

function dragonLine(player, dragon) {
  ensureMoves(dragon);
  const type = dragon.combatType || dragon.type || dragonProfile(dragon.species, dragon.dragonClass || dragon.element).type;
  const hp = Math.max(0, Number(dragon.hp) || 0);
  const maxHp = Math.max(hp, Number(dragon.maxHp) || hp);
  return '*' + tag(player.jid) + '* - ' + clean(dragon.species) +
    ' (HP: ' + hp + ' / ' + maxHp + ' | Level: ' + (Number(dragon.level) || 1) +
    ' | Moves: ' + dragon.moves.length + ' | Type: ' + clean(String(type).charAt(0).toUpperCase() + String(type).slice(1)) + ')';
}

export function battleStartedText(players) {
  return '🌀 *Dragon Battle Started!* 🌀\n\n' +
    players.map(({ player, dragon }) => dragonLine({ jid: player.jid }, dragon)).join('\n\n');
}

// Shared turn message helpers for PvP, wild, dungeon and Colossus battles.
export const mentionTag = jid => '@' + String(jid || '').split('@')[0].split(':')[0];
export const mentionId = jid => String(jid || '').split('@')[0].split(':')[0];
export const playerTag = jid => '*' + mentionTag(jid) + '*\'s';

export function attackText(attackerLabel, species, move, targetLabel) {
  return (attackerLabel ? attackerLabel + ' ' : '') +
    '*' + CLEAN(species) + '* used *' + CLEAN(move) + '* at ' + targetLabel;
}
export function damageText(attackerLabel, species, damage, targetLabel) {
  return (attackerLabel ? attackerLabel + ' ' : '') +
    '*' + CLEAN(species) + ' ATTACK* dealt a damage of *' + damage + '* to ' + targetLabel;
}
export function missText(attackerLabel, species) {
  return '💨 ' + (attackerLabel ? attackerLabel + ' ' : '') + '*' + CLEAN(species) + '* missed. It missed.';
}
export function faintText(species) {
  return '💀 *' + CLEAN(species) + '* has fainted!';
}
export function hpText(ownerLabel, species, hp, maxHp) {
  return ('❤️ ' + (ownerLabel ? ownerLabel + ' ' : '') + '*' + CLEAN(species) + '* HP: ' + (Number(hp) || 0) + ' / ' + (Number(maxHp) || 0));
}

// Short reaction lines on big hits, weak hits, misses and type matchups.
export function reactionText({ missed, damage, targetMaxHp, effectiveness } = {}) {
  const dmg = Math.max(0, Number(damage) || 0);
  const max = Math.max(0, Number(targetMaxHp) || 0);
  if (missed) return '💨 So close! The attack went wide.';
  if (effectiveness === 'super effective') return '💥 A critical hit! The arena shook.';
  if (effectiveness === 'not very effective') return '🪨 It barely moved!';
  if (max > 0 && dmg >= max * 0.4) return '💥 A heavy hit! The enemy staggered.';
  if (dmg > 0 && dmg <= 5) return '🪶 A weak hit! It barely scratched.';
  return '';
}

// Battle emotes: a short line shown before a rider's attack.
export const BATTLE_EMOTES = Object.freeze({
  roar: species => '📣 ' + species + ' roars! The arena trembles.',
  taunt: species => '📣 ' + species + ' snaps at the enemy!',
  cheer: species => '📣 ' + species + ' lets out a battle cry!',
  growl: species => '📣 ' + species + ' growls low.'
});
export function emoteText(key, species) {
  const line = (BATTLE_EMOTES[key] || BATTLE_EMOTES.roar)(String(species || 'Your dragon'));
  return line;
}
export function randomEmote(species) {
  const keys = Object.keys(BATTLE_EMOTES);
  return emoteText(keys[randomInt(keys.length)], species);
}

export function turnText({ attackerLabel, species, move, targetLabel, missed, damage, emote, targetMaxHp, effectiveness }) {
  const lines = [];
  if (emote) lines.push(emote);
  lines.push(attackText(attackerLabel, species, move, targetLabel));
  lines.push(missed ? missText(attackerLabel, species) : damageText(attackerLabel, species, damage, targetLabel));
  const reaction = reactionText({ missed, damage, targetMaxHp, effectiveness });
  if (reaction) lines.push(reaction);
  return lines.join('\n');
}
