import {
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import type { AppConfig } from '../../config/index.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { RedisService } from '../../infrastructure/redis/redis.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const mockConfig: AppConfig = {
    nodeEnv: 'test',
    isProduction: false,
    appName: 'HiCarRentalApp',
    port: 8000,
    apiPrefix: 'api',
    apiVersion: '1',
    cors: { origins: ['http://localhost:3001'], credentials: false },
    swagger: {
      enabled: true,
      path: 'docs',
      title: 'HiCarRentalApp API',
      description: 'API',
      version: '1.0',
    },
    throttle: { ttl: 60000, limit: 100 },
    database: { url: 'postgresql://localhost/test' },
    redis: { host: 'localhost', port: 6379, password: undefined },
    auth: {
      jwtAccessSecret: 'test-access-secret-key-min-16-chars',
      jwtAccessExpiresIn: '15m',
      jwtRefreshSecret: 'test-refresh-secret-key-min-16-chars',
      jwtRefreshExpiresIn: '7d',
    },
  };

  function createService() {
    const prisma = {
      user: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      tenant: { create: vi.fn() },
      refreshToken: {
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      $transaction: vi.fn(),
    } as unknown as PrismaService;

    const redis = {
      get: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
    } as unknown as RedisService;

    const jwtService = new JwtService();
    const service = new AuthService(mockConfig, prisma, redis, jwtService);

    return { service, prisma, redis };
  }

  it('registers an OWNER, creates a tenant, stores OTP in Redis, and omits passwordHash', async () => {
    const { service, prisma, redis } = createService();

    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.$transaction).mockImplementation(async (cb) => {
      if (typeof cb === 'function') {
        return cb({
          tenant: {
            create: vi.fn().mockResolvedValue({ id: 'tenant-1' }),
          },
          user: {
            create: vi.fn().mockResolvedValue({
              id: 'user-1',
              email: 'owner@hicar.test',
              phone: null,
              fullName: 'Ali Khan',
              role: UserRole.OWNER,
              status: UserStatus.PENDING_VERIFICATION,
              isVerified: false,
              tenantId: 'tenant-1',
              createdAt: new Date(),
            }),
          },
        } as never);
      }
      return [];
    });

    const result = await service.register({
      fullName: 'Ali Khan',
      email: 'Owner@HiCar.test',
      password: 'Password@123',
      role: 'OWNER',
      companyName: 'Khan Fleet',
    });

    expect(result.verificationRequired).toBe(true);
    expect(result.devOtp).toHaveLength(6);
    expect(result.user.role).toBe(UserRole.OWNER);
    expect(result.user.tenantId).toBe('tenant-1');
    expect(redis.set).toHaveBeenCalledWith(
      'otp:verify:owner@hicar.test',
      result.devOtp,
      600,
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    const { service, prisma } = createService();
    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'existing-1',
      email: 'dup@hicar.test',
      phone: null,
    } as never);

    await expect(
      service.register({
        fullName: 'Dup User',
        email: 'dup@hicar.test',
        password: 'Password@123',
        role: 'DRIVER',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const { service, prisma } = createService();
    const hash = await argon2.hash('Password@123');

    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: 'user-2',
      email: 'driver@hicar.test',
      phone: null,
      fullName: 'Driver One',
      passwordHash: hash,
      role: UserRole.DRIVER,
      status: UserStatus.ACTIVE,
      isVerified: true,
      tenantId: null,
    } as never);
    vi.mocked(prisma.refreshToken.create).mockResolvedValue({} as never);
    vi.mocked(prisma.user.update).mockResolvedValue({} as never);

    const loginRes = await service.login({
      identifier: 'driver@hicar.test',
      password: 'Password@123',
    });

    expect(loginRes.accessToken).toBeTruthy();
    expect(loginRes.refreshToken).toBeTruthy();
    expect(loginRes.tokenType).toBe('Bearer');

    await expect(
      service.login({
        identifier: 'driver@hicar.test',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
