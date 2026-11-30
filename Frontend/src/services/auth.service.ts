import { API_ENDPOINTS } from '@/constants/api.constants';
import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  AuthTokensResponse,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
} from '@/types/auth.types';

export const authService = {
  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<RegisterResponse>>(
      API_ENDPOINTS.AUTH.REGISTER,
      payload,
    );
    return data.data;
  },

  async verifyOtp(
    payload: VerifyOtpPayload,
  ): Promise<{ verified: boolean; user: AuthUser }> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ verified: boolean; user: AuthUser }>
    >(API_ENDPOINTS.AUTH.VERIFY_OTP, payload);
    return data.data;
  },

  async resendOtp(
    payload: ResendOtpPayload,
  ): Promise<{ sent: boolean; devOtp?: string }> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ sent: boolean; devOtp?: string }>
    >(API_ENDPOINTS.AUTH.RESEND_OTP, payload);
    return data.data;
  },

  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<LoginResponse>>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    );
    return data.data;
  },

  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<AuthTokensResponse>
    >(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
    return data.data;
  },

  async logout(refreshToken: string): Promise<{ loggedOut: boolean }> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ loggedOut: boolean }>
    >(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken });
    return data.data;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<{ sent: boolean; devOtp?: string }> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ sent: boolean; devOtp?: string }>
    >(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
    return data.data;
  },

  async resetPassword(
    payload: ResetPasswordPayload,
  ): Promise<{ passwordReset: boolean }> {
    const { data } = await apiClient.post<
      ApiSuccessResponse<{ passwordReset: boolean }>
    >(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    return data.data;
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await apiClient.get<ApiSuccessResponse<AuthUser>>(
      API_ENDPOINTS.AUTH.ME,
    );
    return data.data;
  },
};
