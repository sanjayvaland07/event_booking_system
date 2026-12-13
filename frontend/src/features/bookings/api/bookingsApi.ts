import { authHeaders, requestJson } from '../../../shared/api/apiClient';
import type {
  PaginatedResponse,
  PaginationParams,
} from '../../../shared/types/pagination.types';
import type {
  BookingItem,
  CancelBookingResponse,
} from '../types/booking.types';

/** Books tickets for an event via POST /api/events/:id/book. */
export function bookEventTickets(
  token: string,
  eventId: string,
  tickets: number,
): Promise<BookingItem> {
  return requestJson<BookingItem>(`/events/${eventId}/book`, {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ tickets }),
  });
}

/** Fetches the logged-in user's paginated bookings via GET /api/bookings/me. */
export function fetchMyBookings(
  token: string,
  pagination: PaginationParams = {},
): Promise<PaginatedResponse<BookingItem>> {
  const searchParams = new URLSearchParams();
  if (pagination.page !== undefined) {
    searchParams.set('page', String(pagination.page));
  }
  if (pagination.limit !== undefined) {
    searchParams.set('limit', String(pagination.limit));
  }
  const queryString = searchParams.toString();
  const path = queryString ? `/bookings/me?${queryString}` : '/bookings/me';

  return requestJson<PaginatedResponse<BookingItem>>(path, {
    method: 'GET',
    headers: authHeaders(token),
  });
}

/** Cancels a confirmed booking owned by the user via POST /api/bookings/:id/cancel. */
export function cancelMyBooking(
  token: string,
  bookingId: string,
): Promise<CancelBookingResponse> {
  return requestJson<CancelBookingResponse>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
    headers: authHeaders(token),
  });
}
