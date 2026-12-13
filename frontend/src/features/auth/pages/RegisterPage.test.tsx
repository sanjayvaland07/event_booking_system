import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../../events/pages/EventsPage';
import { AuthProvider } from '../context/AuthContext';
import { RegisterPage } from './RegisterPage';

function renderRegisterRoutes() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<EventsPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('RegisterPage', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('validates matching passwords before submitting', async () => {
    const user = userEvent.setup();
    renderRegisterRoutes();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('registers a user, stores JWT, and redirects to events page', async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/register') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'user.jwt.token',
              tokenType: 'Bearer',
              expiresIn: '1d',
              user: {
                id: 'user-1',
                name: 'Alice',
                email: 'alice@example.com',
                role: 'user',
                createdAt: '2026-12-12T10:00:00.000Z',
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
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

    renderRegisterRoutes();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Welcome, Alice/i }),
      ).toBeInTheDocument();
    });
    expect(localStorage.getItem('eventpass_token')).toBe('user.jwt.token');
  });

  it('displays conflict message when email is already registered', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 409,
          message: 'Email is already registered',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderRegisterRoutes();

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/Email is already registered/i),
    ).toBeInTheDocument();
  });
});
