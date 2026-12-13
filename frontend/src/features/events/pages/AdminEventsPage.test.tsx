import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/context/AuthContext';
import { AdminEventsPage } from './AdminEventsPage';

describe('AdminEventsPage', () => {
  const fetchMock = vi.fn();
  const futureDate = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  ).toISOString();

  const adminUser = {
    id: 'adm-1',
    name: 'System Admin',
    email: 'admin@eventpass.com',
    role: 'admin',
    createdAt: '2026-12-12T10:00:00.000Z',
  };

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    localStorage.setItem('eventpass_token', 'adm-tok');
    localStorage.setItem('eventpass_user', JSON.stringify(adminUser));
  });

  it('allows admin to create an event and add seats', async () => {
    const user = userEvent.setup();
    const createdEvent = {
      id: 'evt-1',
      eventCode: 'FEST-001',
      name: 'Summer Fest',
      venue: 'Open Park',
      category: 'festival',
      startsAt: futureDate,
      ticketPrice: 65,
      seatsAvailable: 100,
      createdAt: '2026-12-12T10:00:00.000Z',
      updatedAt: '2026-12-12T10:00:00.000Z',
      deletedAt: null,
    };

    let storedEvents: (typeof createdEvent)[] = [];
    fetchMock.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/auth/me') {
        return Promise.resolve(
          new Response(JSON.stringify(adminUser), { status: 200 }),
        );
      }
      if (url === '/api/events' && init?.method === 'POST') {
        storedEvents = [createdEvent];
        return Promise.resolve(
          new Response(JSON.stringify(createdEvent), { status: 201 }),
        );
      }
      if (url === '/api/events/evt-1/add-seats') {
        storedEvents = [{ ...createdEvent, seatsAvailable: 150 }];
        return Promise.resolve(
          new Response(JSON.stringify(storedEvents[0]), { status: 200 }),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            items: storedEvents,
            meta: {
              page: 1,
              limit: 10,
              total: storedEvents.length,
              totalPages: storedEvents.length > 0 ? 1 : 0,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          }),
          { status: 200 },
        ),
      );
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminEventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/event code/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event code/i), 'FEST-001');
    await user.type(screen.getByLabelText(/event name/i), 'Summer Fest');
    await user.type(screen.getByLabelText(/venue/i), 'Open Park');
    await user.selectOptions(screen.getByLabelText(/category/i), 'festival');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '65');
    await user.clear(screen.getByLabelText(/initial seats/i));
    await user.type(screen.getByLabelText(/initial seats/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('Summer Fest')).toBeInTheDocument();
    expect(screen.getByText(/Upcoming Events \(1\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const addInput = screen.getByLabelText(/seats to add/i);
    await user.clear(addInput);
    await user.type(addInput, '50');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    await waitFor(() => {
      expect(screen.getByText(/150 seats left/i)).toBeInTheDocument();
    });
  });
});
