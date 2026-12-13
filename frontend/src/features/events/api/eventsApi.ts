import { authHeaders, requestJson } from '../../../shared/api/apiClient';
import type {
  PaginatedResponse,
  PaginationParams,
} from '../../../shared/types/pagination.types';
import type {
  CreateEventPayload,
  EventItem,
  SearchEventsParams,
  UpdateEventPayload,
} from '../types/event.types';

/** Fetches paginated upcoming non-deleted events via GET /api/events. */
export function fetchUpcomingEvents(
  token: string,
  pagination: PaginationParams = {},
): Promise<PaginatedResponse<EventItem>> {
  const searchParams = new URLSearchParams();
  if (pagination.page !== undefined) {
    searchParams.set('page', String(pagination.page));
  }
  if (pagination.limit !== undefined) {
    searchParams.set('limit', String(pagination.limit));
  }
  const queryString = searchParams.toString();
  const path = queryString ? `/events?${queryString}` : '/events';

  return requestJson<PaginatedResponse<EventItem>>(path, {
    method: 'GET',
    headers: authHeaders(token),
  });
}

/** Searches paginated upcoming events via GET /api/events/search with optional filters. */
export function searchUpcomingEvents(
  token: string,
  params: SearchEventsParams,
): Promise<PaginatedResponse<EventItem>> {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  }
  const queryString = searchParams.toString();
  const path = queryString ? `/events/search?${queryString}` : '/events/search';

  return requestJson<PaginatedResponse<EventItem>>(path, {
    method: 'GET',
    headers: authHeaders(token),
  });
}

/** Creates a new event (Admin only) via POST /api/events. */
export function createEvent(
  token: string,
  payload: CreateEventPayload,
): Promise<EventItem> {
  return requestJson<EventItem>('/events', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
}

/** Updates an event's details without altering seats (Admin only) via PUT /api/events/:id. */
export function updateEvent(
  token: string,
  eventId: string,
  payload: UpdateEventPayload,
): Promise<EventItem> {
  return requestJson<EventItem>(`/events/${eventId}`, {
    method: 'PUT',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
}

/** Soft-deletes an event (Admin only) via DELETE /api/events/:id. */
export function deleteEvent(
  token: string,
  eventId: string,
): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(`/events/${eventId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

/** Adds seats to an event (Admin only) via POST /api/events/:id/add-seats. */
export function addEventSeats(
  token: string,
  eventId: string,
  seats: number,
): Promise<EventItem> {
  return requestJson<EventItem>(`/events/${eventId}/add-seats`, {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ seats }),
  });
}
