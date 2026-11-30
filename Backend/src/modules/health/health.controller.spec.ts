import { Test, TestingModule } from '@nestjs/testing';
import { appConfig, type AppConfig } from '../../config/index.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  let controller: HealthController;

  const mockConfig: AppConfig = {
    nodeEnv: 'test',
    isProduction: false,
    appName: 'HiCarRentalApp',
    port: 8000,
    apiPrefix: 'api',
    apiVersion: '1',
    cors: { origins: ['http://localhost:3001'], credentials: false },
    swagger: {
      enabled: false,
      path: 'docs',
      title: 'HiCarRentalApp API',
      description: 'API',
      version: '1.0',
    },
    throttle: { ttl: 60000, limit: 100 },
    database: { url: '' },
    redis: { host: 'localhost', port: 6379, password: undefined },
    auth: {
      jwtAccessSecret: 'test-access-secret',
      jwtAccessExpiresIn: '15m',
      jwtRefreshSecret: 'test-refresh-secret',
      jwtRefreshExpiresIn: '7d',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: appConfig.KEY, useValue: mockConfig },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should return application health status without external dependencies', () => {
    const result = controller.check();

    expect(result.name).toBe('HiCarRentalApp');
    expect(result.status).toBe('ok');
    expect(typeof result.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
    expect(typeof result.uptime).toBe('number');
    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });
});
