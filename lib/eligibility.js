import { readDatabase } from './database.js';
export function hasStarter(player) {
  if (!player || !Array.isArray(player.dragons)) return false;
  const dragons = player.dragons;
  if (player.starterDragonId) {
    return dragons.some(d => d && d.id === player.starterDragonId && !d.creatorBound);
  }
  return dragons.some(d => d && !d.creatorBound && (d.isStarter === true || d.starterGrowth === true || d.starterOrigin));
}
export function starterRequiredMessage(prefix = '!') {
  return '🐉 You do not have a starter dragon yet! Use *' + prefix + 'starthunt* to begin your dragon selection journey.';
}
export async function requireStarter(sender, reply, prefix = '!') {
  const player = (await readDatabase()).players[sender];
  if (!hasStarter(player)) {
    await reply(starterRequiredMessage(prefix));
    return false;
  }
  return true;
}
