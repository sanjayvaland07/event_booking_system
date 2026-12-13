import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bookEventTickets,
  cancelMyBooking,
  fetchMyBookings,
} from './bookingsApi';

describe('bookingsApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('books tickets, lists my bookings, and cancels a booking', async () => {
    const booking = {
      id: 'bk-1',
      userId: 'u-1',
      eventId: 'evt-1',
      tickets: 2,
      unitPrice: 45,
      totalPrice: 90,
      status: 'confirmed',
      bookedAt: '2026-12-12T10:00:00.000Z',
      cancelledAt: null,
    };

    const paginatedBookings = {
      items: [booking],
      meta: {
        page: 1,
        limit: 8,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify(booking), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(paginatedBookings), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...booking,
            status: 'cancelled',
            updatedSeatsAvailable: 100,
          }),
          { status: 200 },
        ),
      );

    const booked = await bookEventTickets('tok-1', 'evt-1', 2);
    const mine = await fetchMyBookings('tok-1', { page: 1, limit: 8 });
    const cancelled = await cancelMyBooking('tok-1', 'bk-1');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/evt-1/book');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/bookings/me?page=1&limit=8');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/bookings/bk-1/cancel');
    expect(booked.totalPrice).toBe(90);
    expect(mine.items).toHaveLength(1);
    expect(cancelled.status).toBe('cancelled');
  });
});
