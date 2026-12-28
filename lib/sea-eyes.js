export const SEA_EYES = Object.freeze([
  { id: 'blazz', name: 'Blazz', sea: 'Fire Sea', power: 'Fire', beastId: 'death', beastName: 'Death the Wolf' },
  { id: 'sino', name: 'Sino', sea: 'Ice Sea', power: 'Ice', beastId: 'orchestra', beastName: 'Orchestra of the Doom Echo' },
  { id: 'dezer', name: 'Dezer', sea: 'Sand Sea', power: 'Sand', beastId: 'goldhuneenay', beastName: 'Goldhuneenay the Inexhaustible' },
  { id: 'aeria', name: 'Aeria', sea: 'Storm Sea', power: 'Storm', beastId: 'siegwurm', beastName: 'Siegwurm the Sky Ruler' },
  { id: 'beru', name: 'Beru', sea: 'Water Sea', power: 'Water', beastId: 'ctarnidd', beastName: 'Ctarnidd of the Abyss' },
  { id: 'vapir', name: 'Vapir', sea: 'Shadow Sea', power: 'Shadows', beastId: 'lycagon', beastName: 'Lycagon the Nightslayer' },
  { id: 'zite', name: 'Zite', sea: 'Star Sea', power: 'Stars', beastId: 'wethermon', beastName: 'Wethermon the Tombguard' }
]);

export function normalizeEyes(player) {
  if (!Array.isArray(player.seaEyes)) player.seaEyes = [];
  if (!Array.isArray(player.colossalBeastsDefeated)) player.colossalBeastsDefeated = [];
  player.colossalBeastsDefeated = [...new Set(player.colossalBeastsDefeated.filter(Boolean))];

  // Preserve every currently owned Eye, including Creator grants and legacy earned Eyes.
  const legacyEarned = Array.isArray(player.beastEarnedEyes) ? player.beastEarnedEyes : [];
  const defeatedEyes = SEA_EYES
    .filter(eye => player.colossalBeastsDefeated.some(key => key === eye.beastId || key === eye.beastName))
    .map(eye => eye.id);
  player.seaEyes = [...new Set([...player.seaEyes, ...legacyEarned, ...defeatedEyes])]
    .filter(id => SEA_EYES.some(eye => eye.id === id));
  player.beastEarnedEyes = [];
}

export function recordColossusDefeat(player, beast) {
  normalizeEyes(player);
  const beastKey = beast?.colossusId || beast?.species || beast?.id;
  if (!beastKey) {
    return { newDefeat: false, defeated: player.colossalBeastsDefeated.length, awarded: [], error: 'Missing Colossus identifier.' };
  }

  if (player.colossalBeastsDefeated.includes(beastKey)) {
    return { newDefeat: false, defeated: player.colossalBeastsDefeated.length, awarded: [] };
  }

  player.colossalBeastsDefeated.push(beastKey);
  const eye = SEA_EYES.find(item => item.beastId === beastKey || item.beastName === beastKey);
  const awarded = [];

  // The milestone is based on unique Colossus defeats, not on how many Eyes remain unowned.
  if (eye && !player.seaEyes.includes(eye.id)) {
    player.seaEyes.push(eye.id);
    awarded.push(eye);
  }

  return {
    newDefeat: true,
    defeated: player.colossalBeastsDefeated.length,
    awarded,
    beast: beast?.species || eye?.beastName || String(beastKey),
    eye: eye || null
  };
}

export function grantSeaEye(player, eyeId) {
  normalizeEyes(player);
  const eye = SEA_EYES.find(item => item.id === String(eyeId || '').toLowerCase());
  if (!eye) return { error: 'Unknown Eye. Choose: ' + SEA_EYES.map(item => item.id).join(', ') + '.' };
  if (player.seaEyes.includes(eye.id)) return { error: 'This player already owns the Eye of ' + eye.name + '.' };
  player.seaEyes.push(eye.id);
  return { eye };
}

export function eyeCollection(player) {
  normalizeEyes(player);
  return SEA_EYES.map(eye => ({ ...eye, owned: player.seaEyes.includes(eye.id) }));
}
