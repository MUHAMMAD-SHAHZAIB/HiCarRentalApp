import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  API_BASE_URL,
  API_ENDPOINTS,
  API_TIMEOUT_MS,
} from '@/constants/api.constants';
import { useAuthStore } from '@/stores/auth.store';
import type { ApiErrorResponse, ApiSuccessResponse } from '@/types/api.types';
import type { AuthTokensResponse } from '@/types/auth.types';

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly errors: ApiErrorResponse['errors'];

  constructor(
    message: string,
    statusCode = 500,
    code = 'UNKNOWN_ERROR',
    errors: ApiErrorResponse['errors'] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export function extractApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiErrorResponse> | undefined;
    if (data && typeof data.message === 'string') {
      return new ApiClientError(
        data.message,
        data.statusCode ?? error.response?.status ?? 500,
        data.code ?? 'API_ERROR',
        Array.isArray(data.errors) ? data.errors : [],
      );
    }
    return new ApiClientError(
      error.message || 'Network request failed',
      error.response?.status ?? 500,
      'NETWORK_ERROR',
    );
  }

  if (error instanceof Error) {
    return new ApiClientError(error.message);
  }

  return new ApiClientError('Unexpected error occurred');
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<AuthTokensResponse> | null = null;

async function refreshAccessToken(refreshToken: string): Promise<AuthTokensResponse> {
  const response = await axios.post<ApiSuccessResponse<AuthTokensResponse>>(
    `${API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
    { refreshToken },
    { timeout: API_TIMEOUT_MS },
  );
  return response.data.data;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    const isAuthRefreshOrLogin =
      originalRequest?.url?.includes(API_ENDPOINTS.AUTH.REFRESH) ||
      originalRequest?.url?.includes(API_ENDPOINTS.AUTH.LOGIN);

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthRefreshOrLogin
    ) {
      const currentRefresh = useAuthStore.getState().refreshToken;
      if (!currentRefresh) {
        useAuthStore.getState().clearSession();
        return Promise.reject(extractApiError(error));
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken(currentRefresh).finally(() => {
            refreshPromise = null;
          });
        }
        const newTokens = await refreshPromise;
        useAuthStore.getState().setTokens(newTokens);
        originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        useAuthStore.getState().clearSession();
        return Promise.reject(extractApiError(refreshErr));
      }
    }

    return Promise.reject(extractApiError(error));
  },
);
