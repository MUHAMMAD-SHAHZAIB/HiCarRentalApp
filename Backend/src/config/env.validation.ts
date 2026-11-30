import Joi from 'joi';

export const DEFAULT_DEV_CORS_ORIGIN = 'http://localhost:3001';

const strictBooleanSchema = Joi.alternatives().try(
  Joi.boolean().strict(),
  Joi.string().valid('true', 'false', 'TRUE', 'FALSE').lowercase(),
);

function validateCorsOrigins(
  value: string,
  helpers: Joi.CustomHelpers,
): string | Joi.ErrorReport {
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (origins.length === 0) {
    return helpers.error('any.invalid');
  }

  for (const origin of origins) {
    if (origin === '*') {
      return helpers.error('any.invalid');
    }
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return helpers.error('any.invalid');
      }
      if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
        return helpers.error('any.invalid');
      }
    } catch {
      return helpers.error('any.invalid');
    }
  }

  return origins.join(',');
}

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  APP_NAME: Joi.string().trim().min(1).default('HiCarRentalApp'),
  PORT: Joi.number().integer().min(1).max(65535).default(8000),
  API_PREFIX: Joi.string()
    .trim()
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .default('api'),
  API_VERSION: Joi.string()
    .trim()
    .pattern(/^[a-zA-Z0-9]+$/)
    .default('1'),
  CORS_ORIGINS: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string().trim().required().custom(validateCorsOrigins),
    otherwise: Joi.string()
      .trim()
      .default(DEFAULT_DEV_CORS_ORIGIN)
      .custom(validateCorsOrigins),
  }),
  CORS_CREDENTIALS: strictBooleanSchema.default(false),
  SWAGGER_ENABLED: strictBooleanSchema.optional(),
  THROTTLE_TTL: Joi.number().integer().min(1000).default(60000),
  THROTTLE_LIMIT: Joi.number().integer().min(1).default(100),

  // Future integrations — optional until implemented
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .optional(),
  JWT_ACCESS_SECRET: Joi.string().min(16).optional(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().optional(),
  JWT_REFRESH_SECRET: Joi.string().min(16).optional(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().optional(),
  REDIS_HOST: Joi.string().optional(),
  REDIS_PORT: Joi.number().integer().min(1).max(65535).optional(),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  UPLOAD_STORAGE_DIR: Joi.string().optional(),
});
