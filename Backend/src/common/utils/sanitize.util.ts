const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'pass',
  'secret',
  'token',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'authorization',
  'cookie',
  'set-cookie',
  'apikey',
  'api_key',
  'x-api-key',
  'clientsecret',
  'client_secret',
  'privatekey',
  'private_key',
  'databaseurl',
  'database_url',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

function redactRecursive(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return '[Circular]';
  }

  if (Array.isArray(value)) {
    seen.add(value);
    return value.map((item) => redactRecursive(item, seen));
  }

  if (!isPlainObject(value)) {
    return value;
  }

  seen.add(value);
  const sanitized: Record<string, unknown> = {};

  for (const [key, nestedValue] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
      continue;
    }

    sanitized[key] = redactRecursive(nestedValue, seen);
  }

  return sanitized;
}

/**
 * Returns a deep-cloned copy with sensitive keys replaced by `[REDACTED]`.
 * Protects against circular references and never mutates the original input.
 */
export function redactSensitiveFields<T>(input: T): T {
  return redactRecursive(input, new WeakSet<object>()) as T;
}
