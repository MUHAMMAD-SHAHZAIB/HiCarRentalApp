import { redactSensitiveFields } from './sanitize.util.js';

describe('redactSensitiveFields', () => {
  it('redacts all required sensitive keys case-insensitively at top level', () => {
    const input: Record<string, string> = {
      password: '123',
      passwordHash: 'hash',
      PASS: 'abc',
      secret: 'sec',
      token: 'tok',
      accessToken: 'at',
      access_token: 'at2',
      refreshToken: 'rt',
      refresh_token: 'rt2',
      Authorization: 'Bearer xyz',
      Cookie: 'sid=1',
      'Set-Cookie': 'sid=2',
      apiKey: 'k1',
      api_key: 'k2',
      'X-API-Key': 'k3',
      clientSecret: 'cs1',
      client_secret: 'cs2',
      privateKey: 'pk1',
      private_key: 'pk2',
      databaseUrl: 'postgres://u:p@h/db',
      database_url: 'postgres://u:p@h/db2',
      publicName: 'HiCarRentalApp',
    };

    const result = redactSensitiveFields(input);

    for (const key of Object.keys(input)) {
      if (key === 'publicName') {
        expect(result[key]).toBe('HiCarRentalApp');
      } else {
        expect(result[key]).toBe('[REDACTED]');
      }
    }
  });

  it('recursively redacts nested objects and arrays containing objects', () => {
    const input = {
      user: {
        email: 'owner@hicar.test',
        password: 'secret-password',
      },
      tokens: [
        { accessToken: 'tok-1', label: 'primary' },
        { refresh_token: 'tok-2', label: 'secondary' },
      ],
    };

    const result = redactSensitiveFields(input);

    expect(result).toEqual({
      user: {
        email: 'owner@hicar.test',
        password: '[REDACTED]',
      },
      tokens: [
        { accessToken: '[REDACTED]', label: 'primary' },
        { refresh_token: '[REDACTED]', label: 'secondary' },
      ],
    });
  });

  it('handles circular references safely without mutating the original input', () => {
    const original: Record<string, unknown> = {
      secret: 'top-secret',
      safe: 'value',
    };
    original.self = original;

    const result = redactSensitiveFields(original);

    expect(result.secret).toBe('[REDACTED]');
    expect(result.safe).toBe('value');
    expect(result.self).toBe('[Circular]');
    expect(original.secret).toBe('top-secret');
  });

  it('handles null, undefined, primitives, and non-plain objects predictably', () => {
    const date = new Date('2026-11-29T00:00:00.000Z');
    expect(redactSensitiveFields(null)).toBeNull();
    expect(redactSensitiveFields(undefined)).toBeUndefined();
    expect(redactSensitiveFields('plain')).toBe('plain');
    expect(redactSensitiveFields(42)).toBe(42);
    expect(redactSensitiveFields({ createdAt: date })).toEqual({
      createdAt: date,
    });
  });
});
