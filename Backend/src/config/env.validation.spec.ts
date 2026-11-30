import { appConfig } from './app.config.js';
import {
  DEFAULT_DEV_CORS_ORIGIN,
  envValidationSchema,
} from './env.validation.js';

describe('envValidationSchema & appConfig', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('applies consistent development defaults when env is empty', () => {
    const { error, value } = envValidationSchema.validate({});

    expect(error).toBeUndefined();
    expect(value).toMatchObject({
      NODE_ENV: 'development',
      APP_NAME: 'HiCarRentalApp',
      PORT: 8000,
      API_PREFIX: 'api',
      API_VERSION: '1',
      CORS_ORIGINS: DEFAULT_DEV_CORS_ORIGIN,
      CORS_CREDENTIALS: false,
      THROTTLE_TTL: 60000,
      THROTTLE_LIMIT: 100,
    });
  });

  it('validates test and production configurations with explicit CORS origins', () => {
    const testRes = envValidationSchema.validate({
      NODE_ENV: 'test',
      PORT: 8080,
      CORS_ORIGINS: 'http://localhost:3001',
    });
    expect(testRes.error).toBeUndefined();

    const prodMissingCors = envValidationSchema.validate({
      NODE_ENV: 'production',
    });
    expect(prodMissingCors.error).toBeDefined();

    const prodValid = envValidationSchema.validate({
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.hicarrental.com',
    });
    expect(prodValid.error).toBeUndefined();
  });

  it('rejects invalid NODE_ENV, ports, booleans, CORS origins, and throttling values', () => {
    expect(
      envValidationSchema.validate({ NODE_ENV: 'staging' }).error,
    ).toBeDefined();
    expect(envValidationSchema.validate({ PORT: 0 }).error).toBeDefined();
    expect(envValidationSchema.validate({ PORT: 70000 }).error).toBeDefined();
    expect(
      envValidationSchema.validate({ SWAGGER_ENABLED: 'yes' }).error,
    ).toBeDefined();
    expect(
      envValidationSchema.validate({ CORS_CREDENTIALS: 'invalid' }).error,
    ).toBeDefined();
    expect(
      envValidationSchema.validate({ CORS_ORIGINS: '*' }).error,
    ).toBeDefined();
    expect(
      envValidationSchema.validate({ CORS_ORIGINS: 'not-a-url' }).error,
    ).toBeDefined();
    expect(
      envValidationSchema.validate({ THROTTLE_TTL: 500 }).error,
    ).toBeDefined();
    expect(
      envValidationSchema.validate({ THROTTLE_LIMIT: 0 }).error,
    ).toBeDefined();
  });

  it('disables Swagger by default in production and enables in development', () => {
    process.env = { ...originalEnv, NODE_ENV: 'development' };
    delete process.env.SWAGGER_ENABLED;
    expect(appConfig().swagger.enabled).toBe(true);

    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.hicarrental.com',
    };
    delete process.env.SWAGGER_ENABLED;
    expect(appConfig().swagger.enabled).toBe(false);
    expect(appConfig().cors.origins).toEqual(['https://app.hicarrental.com']);
  });
});
