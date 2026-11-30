import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { AppConfig } from './app.config.js';

export function setupSwagger(app: INestApplication, config: AppConfig): void {
  if (!config.swagger.enabled) {
    return;
  }

  const documentConfig = new DocumentBuilder()
    .setTitle(config.swagger.title)
    .setDescription(config.swagger.description)
    .setVersion(config.swagger.version)
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT access token (for future protected endpoints)',
      },
      'access-token',
    )
    .addTag('Health', 'Service liveness and readiness endpoints')
    .addTag('Auth', 'Owner and Driver authentication, OTP verification, and session management')
    .build();

  const document = SwaggerModule.createDocument(app, documentConfig);
  SwaggerModule.setup(config.swagger.path, app, document, {
    swaggerOptions: {
      persistAuthorization: !config.isProduction,
    },
  });
}
