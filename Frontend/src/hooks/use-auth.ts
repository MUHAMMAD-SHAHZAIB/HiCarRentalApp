'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { APP_ROUTES } from '@/constants/routes.constants';
import { extractApiError } from '@/lib/api-client';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import type {
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResendOtpPayload,
  ResetPasswordPayload,
  VerifyOtpPayload,
} from '@/types/auth.types';

export const AUTH_QUERY_KEYS = {
  ME: ['auth', 'me'] as const,
};

export function useMeQuery() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: AUTH_QUERY_KEYS.ME,
    queryFn: async () => {
      const user = await authService.getMe();
      setUser(user);
      return user;
    },
    enabled: hasHydrated && Boolean(accessToken),
    staleTime: 60_000,
    retry: false,
  });
}

export function useLoginMutation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      setSession(data.user, {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        tokenType: data.tokenType,
      });
      queryClient.setQueryData(AUTH_QUERY_KEYS.ME, data.user);
      toast.success(`Welcome back, ${data.user.fullName}`);
      router.push(APP_ROUTES.DASHBOARD.ROOT);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useRegisterMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: (data) => {
      const otpHint = data.devOtp ? ` (Dev OTP: ${data.devOtp})` : '';
      toast.success(`Account created! Please verify your OTP.${otpHint}`);
      const params = new URLSearchParams({ email: data.user.email });
      if (data.devOtp) {
        params.set('devOtp', data.devOtp);
      }
      router.push(`${APP_ROUTES.AUTH.VERIFY_OTP}?${params.toString()}`);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useVerifyOtpMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: VerifyOtpPayload) => authService.verifyOtp(payload),
    onSuccess: () => {
      toast.success('Account verified! You can now sign in.');
      router.push(APP_ROUTES.AUTH.LOGIN);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useResendOtpMutation() {
  return useMutation({
    mutationFn: (payload: ResendOtpPayload) => authService.resendOtp(payload),
    onSuccess: (data) => {
      const otpHint = data.devOtp ? ` (Dev OTP: ${data.devOtp})` : '';
      toast.success(`Verification code sent.${otpHint}`);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useForgotPasswordMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) =>
      authService.forgotPassword(payload),
    onSuccess: (data, variables) => {
      const otpHint = data.devOtp ? ` (Dev OTP: ${data.devOtp})` : '';
      toast.success(`If an account exists, a reset code was sent.${otpHint}`);
      const params = new URLSearchParams({ email: variables.email });
      if (data.devOtp) {
        params.set('devOtp', data.devOtp);
      }
      router.push(`${APP_ROUTES.AUTH.RESET_PASSWORD}?${params.toString()}`);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useResetPasswordMutation() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) =>
      authService.resetPassword(payload),
    onSuccess: () => {
      toast.success('Password reset successfully. Please sign in.');
      router.push(APP_ROUTES.AUTH.LOGIN);
    },
    onError: (err) => {
      toast.error(extractApiError(err).message);
    },
  });
}

export function useLogoutMutation() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);

  return useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await authService.logout(refreshToken).catch(() => undefined);
      }
    },
    onSettled: () => {
      clearSession();
      queryClient.clear();
      toast.success('Signed out');
      router.push(APP_ROUTES.AUTH.LOGIN);
    },
  });
}
