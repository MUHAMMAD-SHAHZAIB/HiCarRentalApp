import type { OTP_PURPOSES, USER_ROLES, USER_STATUSES } from '@/constants/app.constants';

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];
export type UserStatus = (typeof USER_STATUSES)[keyof typeof USER_STATUSES];
export type OtpPurpose = (typeof OTP_PURPOSES)[keyof typeof OTP_PURPOSES];

export interface TenantSummary {
  id: string;
  name: string;
  slug: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  isVerified: boolean;
  verifiedAt?: string | null;
  lastLoginAt?: string | null;
  tenantId: string | null;
  tenant?: TenantSummary | null;
  createdAt?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: 'OWNER' | 'DRIVER';
  companyName?: string;
}

export interface RegisterResponse {
  user: AuthUser;
  verificationRequired: boolean;
  devOtp?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
}

export interface LoginResponse extends AuthTokensResponse {
  user: AuthUser;
}

export interface VerifyOtpPayload {
  email: string;
  code: string;
}

export interface ResendOtpPayload {
  email: string;
  purpose: OtpPurpose;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}
