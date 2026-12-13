import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../../shared/api/apiClient';
import { Navbar } from '../../../shared/components/Navbar';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import type { PaginationMeta } from '../../../shared/types/pagination.types';
import { useAuth } from '../../auth/context/AuthContext';
import { cancelMyBooking, fetchMyBookings } from '../api/bookingsApi';
import { BookingCard } from '../components/BookingCard';
import type { BookingItem } from '../types/booking.types';

const BOOKINGS_PAGE_LIMIT = 8;

/** Displays the logged-in user's paginated booking history with cancellation support. */
export function BookingsPage() {
  const { token } = useAuth();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadBookings = useCallback(
    async (targetPage: number) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchMyBookings(token, {
          page: targetPage,
          limit: BOOKINGS_PAGE_LIMIT,
        });
        setBookings(Array.isArray(data?.items) ? data.items : []);
        setMeta(data?.meta ?? null);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load your bookings.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadBookings(page);
  }, [loadBookings, page]);

  async function handleCancel(bookingId: string) {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setCancellingId(bookingId);
    try {
      const updated = await cancelMyBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? {
                ...item,
                status: updated.status,
                cancelledAt: updated.cancelledAt,
              }
            : item,
        ),
      );
      setSuccessMessage('Booking cancelled and seats returned.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to cancel booking.',
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Ticket History
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            View your confirmed and cancelled tickets. Confirmed bookings can be
            cancelled before the event starts.
          </p>
        </div>

        {successMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
            Loading your bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-base font-medium text-slate-200">
              You have no bookings yet
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Browse upcoming events to reserve your tickets.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  isCancelling={cancellingId === booking.id}
                  onCancel={(id) => void handleCancel(id)}
                />
              ))}
            </div>
            <PaginationControls
              meta={meta}
              isLoading={isLoading}
              onPageChange={setPage}
            />
          </>
        )}
      </main>
    </div>
  );
}
