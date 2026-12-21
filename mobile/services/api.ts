
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { getCurrentIdToken } from '@/services/authService';
import { isFirebaseConfigured } from '@/services/firebase';

declare module 'axios' {
  export interface AxiosRequestConfig {
    _authRetry?: boolean;
  }
}

const rawBaseUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  'https://rental-house-manager-api.onrender.com/api';

export const apiClient = axios.create({
  baseURL: rawBaseUrl.replace(/\/+$/, ''),
  // Render Free sleeps when idle; the first request can take ~30-60s to wake.
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach the Firebase ID token on every request.
apiClient.interceptors.request.use(async (config) => {
  if (isFirebaseConfigured) {
    try {
      const token = await getCurrentIdToken();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('[API Authentication Error]', error);
      // Allow request to proceed; backend will return 401 if auth is required.
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError<{ error?: { code?: string } }>(error)) {
      throw error;
    }

    const config = error.config;
    if (
      error.response?.status !== 401 ||
      error.response.data?.error?.code !== 'INVALID_TOKEN' ||
      !config ||
      config._authRetry ||
      !isFirebaseConfigured
    ) {
      throw error;
    }

    config._authRetry = true;
    const freshToken = await getCurrentIdToken(true);
    if (!freshToken) {
      throw error;
    }

    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${freshToken}`);
    return apiClient.request(config);
  },
);

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{
      error?: { message?: string };
      message?: string;
    }>;

    const serverMessage =
      axiosErr.response?.data?.error?.message ??
      axiosErr.response?.data?.message;

    if (serverMessage) return serverMessage;

    if (axiosErr.code === 'ECONNABORTED') {
      return 'Request timed out. Please check your connection.';
    }

    if (!axiosErr.response) {
      return 'Cannot reach the backend server. Check EXPO_PUBLIC_API_URL and confirm the server is running.';
    }

    return `Server error (${axiosErr.response.status}).`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}

export async function checkBackendHealth(): Promise<{
  status: string;
  firebaseAdminReady: boolean;
  firebaseMode: string;
}> {
  const response = await apiClient.get<{
    success: boolean;
    data: {
      status: string;
      firebaseAdminReady: boolean;
      firebaseMode: string;
    };
  }>('/health');

  return response.data.data;
}
