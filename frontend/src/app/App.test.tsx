import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App lazy-loaded routes', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    window.history.pushState({}, '', '/');
  });

  it('lazy-loads LoginPage for unauthenticated users', async () => {
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /welcome back/i }),
      ).toBeInTheDocument();
    });
  });

  it('lazy-loads RegisterPage at /register', async () => {
    window.history.pushState({}, '', '/register');
    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /create your account/i }),
      ).toBeInTheDocument();
    });
  });

  it('lazy-loads AdminEventsPage at /admin for authenticated admins', async () => {
    const adminUser = {
      id: 'adm-1',
      name: 'System Admin',
      email: 'admin@eventpass.com',
      role: 'admin',
      createdAt: '2026-12-12T10:00:00.000Z',
    };
    localStorage.setItem('eventpass_token', 'adm-tok');
    localStorage.setItem('eventpass_user', JSON.stringify(adminUser));
    window.history.pushState({}, '', '/admin');

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(adminUser), { status: 200 }),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            items: [],
            meta: {
              page: 1,
              limit: 10,
              total: 0,
              totalPages: 0,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          }),
          { status: 200 },
        ),
      );
    });

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /manage events/i }),
      ).toBeInTheDocument();
    });
  });
});
