import { Inject, Injectable } from '@nestjs/common';
import type { HealthStatusPayload } from '../../common/types/common.types.js';
import { appConfig, type AppConfig } from '../../config/index.js';

@Injectable()
export class HealthService {
  constructor(
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
  ) {}

  getHealthStatus(): HealthStatusPayload {
    return {
      name: this.config.appName,
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    };
  }
}
