import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/context/AuthContext';
import { EventsPage } from './EventsPage';

describe('EventsPage', () => {
  const fetchMock = vi.fn();

  const futureDate = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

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

  function renderEventsPage() {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );
  }

  it('displays upcoming events, disables sold-out/started Book buttons, and books tickets', async () => {
    const user = userEvent.setup();

    let availableSeats = 10;
    const makeEvents = () => [
      {
        id: 'evt-1',
        eventCode: 'CONC-001',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        startsAt: futureDate,
        ticketPrice: 50,
        seatsAvailable: availableSeats,
        createdAt: '2026-12-12T10:00:00.000Z',
        updatedAt: '2026-12-12T10:00:00.000Z',
        deletedAt: null,
      },
      {
        id: 'evt-2',
        eventCode: 'CONF-002',
        name: 'Sold Out Summit',
        venue: 'Expo Hall',
        category: 'conference',
        startsAt: futureDate,
        ticketPrice: 80,
        seatsAvailable: 0,
        createdAt: '2026-12-12T10:00:00.000Z',
        updatedAt: '2026-12-12T10:00:00.000Z',
        deletedAt: null,
      },
      {
        id: 'evt-3',
        eventCode: 'SPRT-003',
        name: 'Started Match',
        venue: 'Stadium',
        category: 'sports',
        startsAt: pastDate,
        ticketPrice: 40,
        seatsAvailable: 5,
        createdAt: '2026-12-12T10:00:00.000Z',
        updatedAt: '2026-12-12T10:00:00.000Z',
        deletedAt: null,
      },
    ];

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(authUser), { status: 200 }),
        );
      }
      if (url.startsWith('/api/events?')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: makeEvents(),
              meta: {
                page: 1,
                limit: 9,
                total: 3,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
              },
            }),
            { status: 200 },
          ),
        );
      }
      if (url === '/api/events/evt-1/book') {
        availableSeats = 8;
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 'bk-1',
              userId: 'u-1',
              eventId: 'evt-1',
              tickets: 2,
              unitPrice: 50,
              totalPrice: 100,
              status: 'confirmed',
              bookedAt: '2026-12-12T10:00:00.000Z',
              cancelledAt: null,
            }),
            { status: 201 },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
    });

    renderEventsPage();

    await waitFor(() => {
      expect(screen.getByText('Jazz Night')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', {
      name: /book|sold out|started/i,
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]);
    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booked 2 ticket/i)).toBeInTheDocument();
  });

  it('filters upcoming events using search controls', async () => {
    const user = userEvent.setup();

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(authUser), { status: 200 }),
        );
      }
      if (url.startsWith('/api/events/search')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: [
                {
                  id: 'evt-9',
                  eventCode: 'COM-009',
                  name: 'Comedy Gala',
                  venue: 'Laugh Club',
                  category: 'comedy',
                  startsAt: futureDate,
                  ticketPrice: 30,
                  seatsAvailable: 40,
                  createdAt: '2026-12-12T10:00:00.000Z',
                  updatedAt: '2026-12-12T10:00:00.000Z',
                  deletedAt: null,
                },
              ],
              meta: {
                page: 1,
                limit: 9,
                total: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
              },
            }),
            { status: 200 },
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

    renderEventsPage();

    await waitFor(() => {
      expect(
        screen.getByLabelText(/search by event name/i),
      ).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search by event name/i), 'Comedy');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(await screen.findByText('Comedy Gala')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some((c) =>
        String(c[0]).includes('/api/events/search?'),
      ),
    ).toBe(true);
  });

  it('navigates between paginated event pages via PaginationControls', async () => {
    const user = userEvent.setup();

    fetchMock.mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(authUser), { status: 200 }),
        );
      }
      if (url.includes('page=2')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              items: [
                {
                  id: 'evt-p2',
                  eventCode: 'PG-002',
                  name: 'Page Two Show',
                  venue: 'Second Hall',
                  category: 'concert',
                  startsAt: futureDate,
                  ticketPrice: 35,
                  seatsAvailable: 12,
                  createdAt: '2026-12-12T10:00:00.000Z',
                  updatedAt: '2026-12-12T10:00:00.000Z',
                  deletedAt: null,
                },
              ],
              meta: {
                page: 2,
                limit: 9,
                total: 10,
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
            items: [
              {
                id: 'evt-p1',
                eventCode: 'PG-001',
                name: 'Page One Show',
                venue: 'First Hall',
                category: 'concert',
                startsAt: futureDate,
                ticketPrice: 25,
                seatsAvailable: 15,
                createdAt: '2026-12-12T10:00:00.000Z',
                updatedAt: '2026-12-12T10:00:00.000Z',
                deletedAt: null,
              },
            ],
            meta: {
              page: 1,
              limit: 9,
              total: 10,
              totalPages: 2,
              hasNextPage: true,
              hasPreviousPage: false,
            },
          }),
          { status: 200 },
        ),
      );
    });

    renderEventsPage();

    expect(await screen.findByText('Page One Show')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Page Two Show')).toBeInTheDocument();
  });
});
