const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function validateDatabaseShape(data) {
  const errors = [];
  if (!isRecord(data)) return ['database must be an object'];
  if (!isRecord(data.players)) errors.push('players must be an object keyed by player id');
  else {
    for (const [id, player] of Object.entries(data.players)) {
      const path = 'players.' + id;
      if (!isRecord(player)) {
        errors.push(path + ' must be an object');
        continue;
      }
      if (player.dragons !== undefined && !Array.isArray(player.dragons)) errors.push(path + '.dragons must be an array');
      if (player.party !== undefined && !Array.isArray(player.party)) errors.push(path + '.party must be an array');
      if (player.cooldowns !== undefined) {
        if (!isRecord(player.cooldowns)) errors.push(path + '.cooldowns must be an object');
        else for (const [key, deadline] of Object.entries(player.cooldowns)) {
          if (typeof deadline !== 'number' || !Number.isFinite(deadline) || deadline < 0) {
            errors.push(path + '.cooldowns.' + key + ' must be a non-negative finite timestamp');
          }
        }
      }
    }
  }
  if (data.worldEvents !== undefined) {
    if (!isRecord(data.worldEvents)) errors.push('worldEvents must be an object');
    else {
      for (const key of ['spawns', 'battles', 'knownGroups']) {
        if (data.worldEvents[key] !== undefined && !isRecord(data.worldEvents[key])) {
          errors.push('worldEvents.' + key + ' must be an object');
        }
      }
    }
  }
  return errors;
}

export function assertValidDatabase(data) {
  const errors = validateDatabaseShape(data);
  if (errors.length) {
    const error = new TypeError('Database validation failed: ' + errors.join('; '));
    error.code = 'ERR_DATABASE_VALIDATION';
    error.validationErrors = errors;
    throw error;
  }
  return data;
}
