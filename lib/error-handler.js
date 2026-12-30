/**
 * Centralized error classification and structured reporting.
 * Keep log records small and avoid attaching message payloads or credentials.
 */
export function describeError(error, {scope='application', operation='unknown'} = {}) {
  const source = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
  const statusCode = Number(source?.output?.statusCode ?? source?.statusCode);
  const code = source?.code == null ? undefined : String(source.code).slice(0, 80);
  return Object.freeze({
    scope: String(scope).slice(0, 80),
    operation: String(operation).slice(0, 120),
    name: String(source.name || 'Error').slice(0, 120),
    message: String(source.message || 'Unknown error').slice(0, 500),
    ...(code ? {code} : {}),
    ...(Number.isFinite(statusCode) ? {statusCode} : {}),
    timestamp: new Date().toISOString()
  });
}

export function isRecoverableSocketError(error) {
  return error?.message === 'bad-request' &&
    (error?.data === 400 || error?.output?.statusCode === 500);
}

export function reportError(error, options = {}) {
  const record = describeError(error, options);
  const logger = options.logger || console;
  if (typeof logger.error === 'function') logger.error(record);
  return record;
}
