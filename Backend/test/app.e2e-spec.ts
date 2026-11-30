import 'dotenv/config';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  INestApplication,
  Post,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Throttle } from '@nestjs/throttler';
import { IsString, MinLength } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { configureApp } from './../src/app.bootstrap.js';
import { AppModule } from './../src/app.module.js';

class TestCreateDto {
  @IsString()
  @MinLength(3)
  name!: string;
}

@Controller('test-probe')
class TestProbeController {
  @Post('validate')
  validateBody(@Body() dto: TestCreateDto) {
    return { received: dto.name };
  }

  @Get('no-content')
  @HttpCode(HttpStatus.NO_CONTENT)
  noContent(): void {
    return;
  }

  @Get('limited')
  @Throttle({ default: { limit: 2, ttl: 60000 } })
  limited() {
    return { ok: true };
  }
}

describe('Backend Foundation HTTP Integration (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';
    process.env.SWAGGER_ENABLED = 'true';
    process.env.CORS_ORIGINS = 'http://localhost:3001';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestProbeController],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns standard wrapped health response', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body).toMatchObject({
      success: true,
      statusCode: 200,
      message: 'Request successful',
      data: {
        name: 'HiCarRentalApp',
        status: 'ok',
      },
    });
    expect(typeof res.body.timestamp).toBe('string');
    expect(typeof res.body.data.uptime).toBe('number');
  });

  it('GET /api/v1 returns standard wrapped root response', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200);

    expect(res.body).toMatchObject({
      success: true,
      statusCode: 200,
      message: 'Request successful',
      data: 'Hello World!',
    });
  });

  it('GET /api/v1/unknown returns standardized 404 error contract without query string leak', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/unknown?token=secret-value')
      .expect(404);

    expect(res.body).toMatchObject({
      success: false,
      statusCode: 404,
      code: 'NOT_FOUND',
      errors: [],
      path: '/api/v1/unknown',
    });
  });

  it('POST /api/v1/test-probe/validate enforces ValidationPipe and error format', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/test-probe/validate')
      .send({ name: 'a', extra: 'blocked' })
      .expect(400);

    expect(res.body).toMatchObject({
      success: false,
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      path: '/api/v1/test-probe/validate',
    });
    expect(res.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('GET /api/v1/test-probe/no-content returns empty 204 without wrapping', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/test-probe/no-content')
      .expect(204);

    expect(res.text).toBe('');
  });

  it('allows approved CORS origin and rejects unapproved CORS origin', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:3001')
      .expect(200);

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3001',
    );

    const rejected = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('Origin', 'http://evil.example.com')
      .expect(200);

    expect(rejected.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces route-level rate limiting (429 TOO_MANY_REQUESTS)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/test-probe/limited')
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/test-probe/limited')
      .expect(200);

    const limited = await request(app.getHttpServer())
      .get('/api/v1/test-probe/limited')
      .expect(429);

    expect(limited.body).toMatchObject({
      success: false,
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
    });
  });

  it('serves Swagger docs when enabled and disables when SWAGGER_ENABLED=false', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);

    process.env.SWAGGER_ENABLED = 'false';
    const disabledModule: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const disabledApp = disabledModule.createNestApplication();
    configureApp(disabledApp);
    await disabledApp.init();

    await request(disabledApp.getHttpServer()).get('/docs').expect(404);
    await disabledApp.close();
  });

  it('completes full Owner Auth lifecycle (register -> verify-otp -> login -> me -> refresh -> logout)', async () => {
    const email = `e2e-owner-${Date.now()}@hicarrental.test`;

    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'E2E Owner',
        email,
        password: 'StrongPass@123',
        role: 'OWNER',
        companyName: 'E2E Fleet Co',
      })
      .expect(201);

    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.user.role).toBe('OWNER');
    expect(regRes.body.data.user.tenantId).toBeTruthy();
    expect(regRes.body.data.devOtp).toHaveLength(6);

    const verifyRes = await request(app.getHttpServer())
      .post('/api/v1/auth/verify-otp')
      .send({ email, code: regRes.body.data.devOtp })
      .expect(200);

    expect(verifyRes.body.data.verified).toBe(true);
    expect(verifyRes.body.data.user.status).toBe('ACTIVE');

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: email, password: 'StrongPass@123' })
      .expect(200);

    const { accessToken, refreshToken } = loginRes.body.data as {
      accessToken: string;
      refreshToken: string;
    };
    expect(accessToken).toBeTruthy();
    expect(refreshToken).toBeTruthy();

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(meRes.body.data.email).toBe(email);
    expect(meRes.body.data.tenant.name).toBe('E2E Fleet Co');
    expect(meRes.body.data.passwordHash).toBeUndefined();

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    expect(refreshRes.body.data.accessToken).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).not.toBe(refreshToken);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({ refreshToken: refreshRes.body.data.refreshToken })
      .expect(200);
  });
});
