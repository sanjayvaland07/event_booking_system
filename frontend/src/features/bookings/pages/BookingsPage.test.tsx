import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/context/AuthContext';
import { BookingsPage } from './BookingsPage';

describe('BookingsPage', () => {
  const fetchMock = vi.fn();
  const futureDate = new Date(
    Date.now() + 5 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

  const authUser = {
    id: 'u-1',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'user',
    createdAt: '2026-12-12T10:00:00.000Z',
  };

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('eventpass_token', 'tok-1');
    localStorage.setItem('eventpass_user', JSON.stringify(authUser));
  });

  it('shows bookings, labels soft-deleted events as "Event removed", and cancels eligible bookings', async () => {
    const user = userEvent.setup();

    const activeBooking = {
      id: 'bk-1',
      userId: 'u-1',
      eventId: 'evt-1',
      tickets: 2,
      unitPrice: 40,
      totalPrice: 80,
      status: 'confirmed',
      bookedAt: '2026-12-12T10:00:00.000Z',
      cancelledAt: null,
      event: {
        id: 'evt-1',
        eventCode: 'CONC-001',
        name: 'Future Concert',
        venue: 'Main Arena',
        category: 'concert',
        startsAt: futureDate,
        ticketPrice: 40,
        seatsAvailable: 50,
        deletedAt: null,
      },
    };

    const deletedEventBooking = {
      id: 'bk-2',
      userId: 'u-1',
      eventId: 'evt-2',
      tickets: 1,
      unitPrice: 25,
      totalPrice: 25,
      status: 'confirmed',
      bookedAt: '2026-12-12T09:00:00.000Z',
      cancelledAt: null,
      event: {
        id: 'evt-2',
        eventCode: 'OLD-002',
        name: 'Old Event',
        venue: 'Small Hall',
        category: 'other',
        startsAt: pastDate,
        ticketPrice: 25,
        seatsAvailable: 10,
        deletedAt: '2026-12-12T09:30:00.000Z',
      },
    };

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(authUser), { status: 200 }),
        );
      }
      if (url.startsWith('/api/bookings/me')) {
        if (url.includes('page=2')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                items: [deletedEventBooking],
                meta: {
                  page: 2,
                  limit: 8,
                  total: 9,
                  totalPages: 2,
                  hasNextPage: false,
                  hasPreviousPage: true,
                },
              }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: [activeBooking, deletedEventBooking],
              meta: {
                page: 1,
                limit: 8,
                total: 9,
                totalPages: 2,
                hasNextPage: true,
                hasPreviousPage: false,
              },
            }),
            { status: 200 },
          ),
        );
      }
      if (url === '/api/bookings/bk-1/cancel') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...activeBooking,
              status: 'cancelled',
              cancelledAt: '2026-12-12T11:00:00.000Z',
              updatedSeatsAvailable: 52,
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <BookingsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Future Concert')).toBeInTheDocument();
    });
    expect(screen.getByText(/Event removed/i)).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', {
      name: /cancel booking/i,
    });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('cancelled')).toBeInTheDocument();
    });
  });
});
