import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../../events/pages/EventsPage';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from './LoginPage';

function renderLoginRoutes() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<EventsPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('logs in an admin user, saves JWT, and redirects to events page', async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/login') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'admin.jwt.token',
              tokenType: 'Bearer',
              expiresIn: '1d',
              user: {
                id: 'admin-1',
                name: 'System Admin',
                email: 'admin@example.com',
                role: 'admin',
                createdAt: '2026-12-12T10:00:00.000Z',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            items: [],
            meta: {
              page: 1,
              limit: 9,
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

    renderLoginRoutes();

    await user.type(screen.getByLabelText(/email address/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'AdminPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Welcome, System Admin/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/admin/i).length).toBeGreaterThan(0);
    expect(localStorage.getItem('eventpass_token')).toBe('admin.jwt.token');
  });

  it('shows backend error message when credentials are invalid', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 401,
          message: 'Invalid email or password',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderLoginRoutes();

    await user.type(screen.getByLabelText(/email address/i), 'wrong@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/Invalid email or password/i),
    ).toBeInTheDocument();
    expect(localStorage.getItem('eventpass_token')).toBeNull();
  });
});
