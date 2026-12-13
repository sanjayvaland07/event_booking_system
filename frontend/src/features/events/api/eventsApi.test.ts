import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  searchUpcomingEvents,
  updateEvent,
} from './eventsApi';

describe('eventsApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  const sampleEvent = {
    id: 'evt-1',
    eventCode: 'CONC-001',
    name: 'Indie Night',
    venue: 'Echo Hall',
    category: 'concert' as const,
    startsAt: '2027-02-01T19:00:00.000Z',
    ticketPrice: 45,
    seatsAvailable: 100,
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    deletedAt: null,
  };

  const paginatedPayload = {
    items: [sampleEvent],
    meta: {
      page: 1,
      limit: 9,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  it('fetches paginated upcoming events with Bearer token', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(paginatedPayload), { status: 200 }),
    );

    const events = await fetchUpcomingEvents('tok-1', { page: 2, limit: 9 });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events?page=2&limit=9',
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer tok-1' },
      }),
    );
    expect(events).toEqual(paginatedPayload);
  });

  it('searches upcoming events with non-empty query params and pagination', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(paginatedPayload), { status: 200 }),
    );

    await searchUpcomingEvents('tok-1', {
      name: 'Indie',
      category: 'concert',
      minPrice: '20',
      venue: '',
      page: 2,
      limit: 9,
    });

    const calledUrl = fetchMock.mock.calls[0][0] as string;
    expect(calledUrl).toContain('/api/events/search?');
    expect(calledUrl).toContain('name=Indie');
    expect(calledUrl).toContain('category=concert');
    expect(calledUrl).toContain('minPrice=20');
    expect(calledUrl).toContain('page=2');
    expect(calledUrl).toContain('limit=9');
    expect(calledUrl).not.toContain('venue=');
  });

  it('calls admin create, update, addSeats, and delete endpoints', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleEvent), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleEvent), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleEvent), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ deleted: true, id: 'evt-1' }), {
          status: 200,
        }),
      );

    await createEvent('adm-tok', {
      eventCode: 'CONC-001',
      name: 'Indie Night',
      venue: 'Echo Hall',
      category: 'concert',
      startsAt: '2027-02-01T19:00:00.000Z',
      ticketPrice: 45,
      seatsAvailable: 100,
    });
    await updateEvent('adm-tok', 'evt-1', { name: 'Indie Night II' });
    await addEventSeats('adm-tok', 'evt-1', 25);
    await deleteEvent('adm-tok', 'evt-1');

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/events/evt-1');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/events/evt-1/add-seats');
    expect(fetchMock.mock.calls[3][0]).toBe('/api/events/evt-1');
    expect(fetchMock.mock.calls[3][1]).toMatchObject({ method: 'DELETE' });
  });
});
