import { INestApplication, VersioningType } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { createGlobalValidationPipe } from './common/pipes/validation.pipe.js';
import {
  appConfig,
  type AppConfig,
  setupSwagger,
} from './config/index.js';

export function configureApp(app: INestApplication): AppConfig {
  const config = app.get<AppConfig>(appConfig.KEY);

  // Do not blindly trust X-Forwarded-* headers without an explicit reverse proxy.
  const httpInstance = app.getHttpAdapter().getInstance() as {
    set?: (setting: string, val: unknown) => void;
  };
  httpInstance.set?.('trust proxy', false);

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
    }),
  );

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow non-browser clients (curl, server-to-server) with no Origin header,
      // and strictly check browser Origin headers against the configured allowlist.
      if (!origin || config.cors.origins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: config.cors.credentials,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  app.setGlobalPrefix(config.apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: config.apiVersion,
  });

  app.useGlobalPipes(createGlobalValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter(config.isProduction));
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
  app.enableShutdownHooks();

  setupSwagger(app, config);

  return config;
}
