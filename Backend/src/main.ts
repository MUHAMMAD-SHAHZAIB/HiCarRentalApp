import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { configureApp } from './app.bootstrap.js';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const config = configureApp(app);

  await app.listen(config.port);

  const baseUrl = `http://localhost:${config.port}`;
  logger.log(
    `${config.appName} API listening on ${baseUrl}/${config.apiPrefix}/v${config.apiVersion} (${config.nodeEnv})`,
  );
  logger.log(
    `Health check: ${baseUrl}/${config.apiPrefix}/v${config.apiVersion}/health`,
  );
  if (config.swagger.enabled) {
    logger.log(`Swagger docs: ${baseUrl}/${config.swagger.path}`);
  }
}

await bootstrap();
