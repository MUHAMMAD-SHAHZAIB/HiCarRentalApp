import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { HealthStatusPayload } from '../../common/types/common.types.js';
import { HealthService } from './health.service.js';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Application liveness check',
    description:
      'Returns basic application health metadata without requiring database or external service connections. Exempt from global throttling for reliable orchestrator probes.',
  })
  @ApiOkResponse({
    description: 'Application is running',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        message: 'Request successful',
        data: {
          name: 'HiCarRentalApp',
          status: 'ok',
          timestamp: '2026-11-29T00:00:00.000Z',
          uptime: 12,
        },
        timestamp: '2026-11-29T00:00:00.000Z',
      },
    },
  })
  check(): HealthStatusPayload {
    return this.healthService.getHealthStatus();
  }
}
