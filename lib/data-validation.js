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
      if (player.inventory !== undefined && !Array.isArray(player.inventory)) errors.push(path + '.inventory must be an array');
      for (const field of ['coins', 'bank']) {
        if (player[field] !== undefined) {
          const balance = Number(player[field]);
          if (!Number.isSafeInteger(balance) || balance < 0) errors.push(path + '.' + field + ' must be a non-negative safe integer');
        }
      }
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
      const spawns = isRecord(data.worldEvents.spawns) ? data.worldEvents.spawns : {};
      for (const [group, spawn] of Object.entries(spawns)) {
        const path = 'worldEvents.spawns.' + group;
        if (!isRecord(spawn)) {
          errors.push(path + ' must be an object');
          continue;
        }
        if (typeof spawn.expiresAt !== 'number' || !Number.isFinite(spawn.expiresAt) || spawn.expiresAt < 0) {
          errors.push(path + '.expiresAt must be a non-negative finite timestamp');
        }
        for (const field of ['createdAt', 'protectedUntil']) {
          if (spawn[field] !== undefined && (typeof spawn[field] !== 'number' || !Number.isFinite(spawn[field]) || spawn[field] < 0)) {
            errors.push(path + '.' + field + ' must be a non-negative finite timestamp');
          }
        }
        if (spawn.publicAnnounced !== undefined && typeof spawn.publicAnnounced !== 'boolean') {
          errors.push(path + '.publicAnnounced must be a boolean');
        }
      }
      const battles = isRecord(data.worldEvents.battles) ? data.worldEvents.battles : {};
      for (const [group, battle] of Object.entries(battles)) {
        const path = 'worldEvents.battles.' + group;
        if (!isRecord(battle)) {
          errors.push(path + ' must be an object');
          continue;
        }
        if (typeof battle.player !== 'string' || !battle.player) errors.push(path + '.player must be a non-empty string');
        if (typeof battle.kind !== 'string' || !battle.kind.trim()) errors.push(path + '.kind must be a non-empty string');
        if (typeof battle.lastActionAt !== 'number' || !Number.isFinite(battle.lastActionAt) || battle.lastActionAt < 0) {
          errors.push(path + '.lastActionAt must be a non-negative finite timestamp');
        }
      }
    }
  }
  if (data.pvpInvites !== undefined) {
    if (!isRecord(data.pvpInvites)) errors.push('pvpInvites must be an object');
    else for (const [group, invite] of Object.entries(data.pvpInvites)) {
      const path = 'pvpInvites.' + group;
      if (!isRecord(invite)) {
        errors.push(path + ' must be an object');
        continue;
      }
      if (typeof invite.from !== 'string' || !invite.from) errors.push(path + '.from must be a non-empty string');
      if (typeof invite.to !== 'string' || !invite.to) errors.push(path + '.to must be a non-empty string');
      if (typeof invite.expiresAt !== 'number' || !Number.isFinite(invite.expiresAt) || invite.expiresAt < 0) {
        errors.push(path + '.expiresAt must be a non-negative finite timestamp');
      }
      if (invite.createdAt !== undefined && (typeof invite.createdAt !== 'number' || !Number.isFinite(invite.createdAt) || invite.createdAt < 0)) {
        errors.push(path + '.createdAt must be a non-negative finite timestamp');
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
