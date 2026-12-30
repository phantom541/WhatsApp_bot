/**
 * Canonical lifecycle helpers for persisted battles.
 * Keep battle-specific fields on the same object so existing commands remain compatible.
 */
export const BATTLE_STATES = Object.freeze({
  ACTIVE: 'active',
  FINISHED: 'finished'
});

export function createBattleState({kind, now = Date.now(), ...details} = {}) {
  if (typeof kind !== 'string' || !kind.trim()) {
    throw new TypeError('Battle kind is required.');
  }
  if (!Number.isFinite(now) || now < 0) {
    throw new TypeError('Battle timestamp must be a non-negative finite number.');
  }
  return {
    ...details,
    kind,
    status: BATTLE_STATES.ACTIVE,
    startedAt: now,
    lastActionAt: now
  };
}

export function touchBattleState(battle, now = Date.now()) {
  if (!battle || battle.status === BATTLE_STATES.FINISHED) {
    return false;
  }
  if (!Number.isFinite(now) || now < 0) {
    throw new TypeError('Battle timestamp must be a non-negative finite number.');
  }
  battle.lastActionAt = now;
  return true;
}

export function finishBattleState(battle, {now = Date.now(), reason = 'completed'} = {}) {
  if (!battle || battle.status === BATTLE_STATES.FINISHED) {
    return false;
  }
  if (!Number.isFinite(now) || now < 0) {
    throw new TypeError('Battle timestamp must be a non-negative finite number.');
  }
  battle.status = BATTLE_STATES.FINISHED;
  battle.finishedAt = now;
  battle.finishReason = String(reason);
  return true;
}

export function isActiveBattleState(battle) {
  return Boolean(battle && battle.status !== BATTLE_STATES.FINISHED);
}
