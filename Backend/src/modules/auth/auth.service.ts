import { createHash, randomInt, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { appConfig, type AppConfig } from '../../config/index.js';
import { PrismaService } from '../../database/prisma.service.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResendOtpDto } from './dto/resend-otp.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { VerifyOtpDto } from './dto/verify-otp.dto.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';

const OTP_TTL_SECONDS = 600;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = randomInt(1000, 9999);
  return `${base || 'tenant'}-${suffix}`;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(appConfig.KEY)
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: phone ? [{ email }, { phone }] : [{ email }],
      },
      select: { id: true, email: true, phone: true },
    });

    if (existing) {
      throw new ConflictException(
        existing.email === email
          ? 'An account with this email already exists'
          : 'An account with this phone number already exists',
      );
    }

    const passwordHash = await argon2.hash(dto.password);
    const role = dto.role === 'OWNER' ? UserRole.OWNER : UserRole.DRIVER;

    const user = await this.prisma.$transaction(async (tx) => {
      let tenantId: string | null = null;

      if (role === UserRole.OWNER) {
        const tenantName = dto.companyName?.trim() || `${dto.fullName.trim()} Fleet`;
        const tenant = await tx.tenant.create({
          data: {
            name: tenantName,
            slug: slugify(tenantName),
          },
        });
        tenantId = tenant.id;
      }

      return tx.user.create({
        data: {
          email,
          phone,
          fullName: dto.fullName.trim(),
          passwordHash,
          role,
          status: UserStatus.PENDING_VERIFICATION,
          isVerified: false,
          tenantId,
        },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          role: true,
          status: true,
          isVerified: true,
          tenantId: true,
          createdAt: true,
        },
      });
    });

    const otp = String(randomInt(100000, 999999));
    await this.redis.set(`otp:verify:${email}`, otp, OTP_TTL_SECONDS);

    return {
      user,
      verificationRequired: true,
      ...(this.config.isProduction ? {} : { devOtp: otp }),
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const key = `otp:verify:${email}`;
    const storedOtp = await this.redis.get(key);

    if (!storedOtp || storedOtp !== dto.code.trim()) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, status: true },
    });

    if (!user) {
      throw new BadRequestException('Account not found');
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        status:
          user.status === UserStatus.SUSPENDED
            ? UserStatus.SUSPENDED
            : UserStatus.ACTIVE,
        verifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        isVerified: true,
        tenantId: true,
      },
    });

    await this.redis.del(key);

    return { verified: true, user: updated };
  }

  async resendOtp(dto: ResendOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, isVerified: true },
    });

    if (!user) {
      return {
        sent: true,
      };
    }

    const prefix =
      dto.purpose === 'PASSWORD_RESET' ? 'otp:reset' : 'otp:verify';
    const otp = String(randomInt(100000, 999999));
    await this.redis.set(`${prefix}:${email}`, otp, OTP_TTL_SECONDS);

    return {
      sent: true,
      ...(this.config.isProduction ? {} : { devOtp: otp }),
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();
    const isEmail = identifier.includes('@');

    const user = await this.prisma.user.findFirst({
      where: isEmail ? { email: identifier.toLowerCase() } : { phone: identifier },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        passwordHash: true,
        role: true,
        status: true,
        isVerified: true,
        tenantId: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException('Your account has been suspended');
    }

    const tokens = await this.issueTokens({
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        status: user.status,
        isVerified: user.isVerified,
        tenantId: user.tenantId,
      },
      ...tokens,
    };
  }

  async refresh(dto: RefreshTokenDto) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        dto.refreshToken,
        { secret: this.config.auth.jwtRefreshSecret },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const tokenHash = hashToken(dto.refreshToken);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            tenantId: true,
          },
        },
      },
    });

    if (
      !storedToken ||
      storedToken.revokedAt !== null ||
      storedToken.expiresAt <= new Date() ||
      storedToken.user.status === UserStatus.SUSPENDED
    ) {
      throw new UnauthorizedException('Refresh token is revoked or expired');
    }

    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(storedToken.user);
  }

  async logout(dto: RefreshTokenDto) {
    const tokenHash = hashToken(dto.refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return { sent: true };
    }

    const otp = String(randomInt(100000, 999999));
    await this.redis.set(`otp:reset:${email}`, otp, OTP_TTL_SECONDS);

    return {
      sent: true,
      ...(this.config.isProduction ? {} : { devOtp: otp }),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const key = `otp:reset:${email}`;
    const storedOtp = await this.redis.get(key);

    if (!storedOtp || storedOtp !== dto.code.trim()) {
      throw new BadRequestException('Invalid or expired reset code');
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException('Account not found');
    }

    const newHash = await argon2.hash(dto.newPassword);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.redis.del(key);

    return { passwordReset: true };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        status: true,
        isVerified: true,
        verifiedAt: true,
        lastLoginAt: true,
        tenantId: true,
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    role: UserRole;
    tenantId: string | null;
  }) {
    const jti = randomUUID();
    const basePayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    const accessToken = await this.jwtService.signAsync(
      { ...basePayload, type: 'access' } satisfies JwtPayload,
      {
        secret: this.config.auth.jwtAccessSecret,
        expiresIn: this.config.auth.jwtAccessExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { ...basePayload, type: 'refresh', jti } satisfies JwtPayload,
      {
        secret: this.config.auth.jwtRefreshSecret,
        expiresIn: this.config.auth.jwtRefreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
    };
  }
}
