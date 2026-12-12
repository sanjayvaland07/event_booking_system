import {
  ApiError,
  authHeaders,
  requestJson,
} from '../../../shared/api/apiClient';
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../types/auth.types';

export { ApiError };

/** Registers a new user account via POST /api/auth/register. */
export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

/** Authenticates a user or admin account via POST /api/auth/login. */
export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

/** Fetches the current authenticated user profile via GET /api/auth/me. */
export function fetchCurrentUser(token: string): Promise<AuthUser> {
  return requestJson<AuthUser>('/auth/me', {
    method: 'GET',
    headers: authHeaders(token),
  });
}
