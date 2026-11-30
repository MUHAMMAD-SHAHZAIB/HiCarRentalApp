import { ConfigType, registerAs } from '@nestjs/config';
import { DEFAULT_DEV_CORS_ORIGIN } from './env.validation.js';

export type NodeEnvironment = 'development' | 'test' | 'production';

function parseOrigins(rawOrigins: string | undefined): string[] {
  if (!rawOrigins) {
    return [DEFAULT_DEV_CORS_ORIGIN];
  }
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') {
    return fallback;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') {
    return true;
  }
  if (normalized === 'false') {
    return false;
  }
  return fallback;
}

export const appConfig = registerAs('app', () => {
  const nodeEnv = (process.env.NODE_ENV ?? 'development') as NodeEnvironment;
  const isProduction = nodeEnv === 'production';
  const appName = process.env.APP_NAME ?? 'HiCarRentalApp';

  return {
    nodeEnv,
    isProduction,
    appName,
    port: Number(process.env.PORT ?? 8000),
    apiPrefix: process.env.API_PREFIX ?? 'api',
    apiVersion: process.env.API_VERSION ?? '1',
    cors: {
      origins: isProduction
        ? parseOrigins(process.env.CORS_ORIGINS)
        : parseOrigins(process.env.CORS_ORIGINS ?? DEFAULT_DEV_CORS_ORIGIN),
      credentials: parseBoolean(process.env.CORS_CREDENTIALS, false),
    },
    swagger: {
      enabled: parseBoolean(process.env.SWAGGER_ENABLED, !isProduction),
      path: 'docs',
      title: `${appName} API`,
      description:
        'HiCarRentalApp Car Rental & Fleet Management REST API documentation',
      version: '1.0',
    },
    throttle: {
      ttl: Number(process.env.THROTTLE_TTL ?? 60000),
      limit: Number(process.env.THROTTLE_LIMIT ?? 100),
    },
    database: {
      url: process.env.DATABASE_URL ?? '',
    },
    redis: {
      host: process.env.REDIS_HOST ?? 'localhost',
      port: Number(process.env.REDIS_PORT ?? 6379),
      password: process.env.REDIS_PASSWORD || undefined,
    },
    auth: {
      jwtAccessSecret:
        process.env.JWT_ACCESS_SECRET ??
        (isProduction ? '' : 'hicar-dev-access-secret-key-change-in-prod-32chars'),
      jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
      jwtRefreshSecret:
        process.env.JWT_REFRESH_SECRET ??
        (isProduction ? '' : 'hicar-dev-refresh-secret-key-change-in-prod-32chars'),
      jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    },
  };
});

export type AppConfig = ConfigType<typeof appConfig>;
