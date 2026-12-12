import { authHeaders, requestJson } from '../../../shared/api/apiClient';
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

/** Fetches the logged-in user's bookings via GET /api/bookings/me. */
export function fetchMyBookings(token: string): Promise<BookingItem[]> {
  return requestJson<BookingItem[]>('/bookings/me', {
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
