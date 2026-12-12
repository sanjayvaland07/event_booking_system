import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  fetchCurrentUser,
  loginUser,
  registerUser,
} from './authApi';

describe('authApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('registers a user via POST /api/auth/register', async () => {
    const mockPayload = {
      accessToken: 'jwt-token',
      tokenType: 'Bearer',
      expiresIn: '1d',
      user: {
        id: 'u1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
        createdAt: '2026-12-12T10:00:00.000Z',
      },
    };

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(mockPayload), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await registerUser({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
        }),
      }),
    );
    expect(result).toEqual(mockPayload);
  });

  it('logs in user or admin via POST /api/auth/login', async () => {
    const mockPayload = {
      accessToken: 'admin-jwt',
      tokenType: 'Bearer',
      expiresIn: '1d',
      user: {
        id: 'a1',
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: '2026-12-12T10:00:00.000Z',
      },
    };

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await loginUser({
      email: 'admin@example.com',
      password: 'AdminPass123!',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
      }),
    );
    expect(result.user.role).toBe('admin');
  });

  it('fetches authenticated profile with Bearer token', async () => {
    const user = {
      id: 'u1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      createdAt: '2026-12-12T10:00:00.000Z',
    };

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(user), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const result = await fetchCurrentUser('my-jwt');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/me',
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer my-jwt' },
      }),
    );
    expect(result).toEqual(user);
  });

  it('formats array validation errors into ApiError', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 400,
          message: ['Password must be at least 8 characters long'],
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      registerUser({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      }),
    ).rejects.toThrowError(
      new ApiError('Password must be at least 8 characters long', 400),
    );
  });
});
