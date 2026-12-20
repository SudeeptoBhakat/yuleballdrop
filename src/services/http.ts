import axios, { AxiosError } from 'axios';
import type { FieldErrors } from '@/lib/validation';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '/api';

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

type TokenGetter = () => Promise<string | null> | string | null;

let tokenGetter: TokenGetter | null = null;

/** Wired once by the Cognito auth service. */
export function setAuthTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

http.interceptors.request.use(async (config) => {
  if (!tokenGetter) return config;
  try {
    const token = await tokenGetter();
    if (token) {
      if (config.headers && typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${token}`);
      } else {
        (config.headers as unknown as Record<string, string>).Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // If the token cannot be read, let the request proceed unauthenticated and
    // allow the API to answer with 401.
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    const isAuthAttempt = url.startsWith('/auth/login') || url.startsWith('/auth/signup') || url.startsWith('/auth/me');
    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('yule:unauthorized'));
    }
    return Promise.reject(error);
  },
);

interface ApiErrorPayload {
  message?: string;
  code?: string;
  fieldErrors?: FieldErrors;
}

export function getApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): {
  message: string;
  status: number | null;
  code: string | null;
  fieldErrors: FieldErrors;
} {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as ApiErrorPayload | undefined;
    const status = error.response?.status ?? null;
    let message = payload?.message;
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'The request took too long. Please check your connection and try again.';
      else if (!error.response) message = 'We couldn’t reach the server. Check your connection and try again.';
      else message = fallback;
    }
    return {
      message: message ?? fallback,
      status,
      code: payload?.code ?? null,
      fieldErrors: payload?.fieldErrors ?? {},
    };
  }
  if (error instanceof Error && error.message) {
    return { message: error.message, status: null, code: null, fieldErrors: {} };
  }
  return { message: fallback, status: null, code: null, fieldErrors: {} };
}

export function getApiErrorMessage(error: unknown, fallback?: string) {
  return getApiError(error, fallback).message;
}
