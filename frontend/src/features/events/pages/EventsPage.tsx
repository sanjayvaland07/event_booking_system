import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../../shared/api/apiClient';
import { Navbar } from '../../../shared/components/Navbar';
import { formatCurrency } from '../../../shared/utils/formatters';
import { useAuth } from '../../auth/context/AuthContext';
import { bookEventTickets } from '../../bookings/api/bookingsApi';
import { BookTicketsModal } from '../../bookings/components/BookTicketsModal';
import { fetchUpcomingEvents, searchUpcomingEvents } from '../api/eventsApi';
import { EventCard } from '../components/EventCard';
import { EventSearchBar } from '../components/EventSearchBar';
import type { EventItem, SearchEventsParams } from '../types/event.types';

const EMPTY_FILTERS: SearchEventsParams = {
  name: '',
  venue: '',
  category: '',
  fromDate: '',
  toDate: '',
  minPrice: '',
  maxPrice: '',
};

/** Upcoming events homepage with search/filtering and ticket booking. */
export function EventsPage() {
  const { user, token } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<SearchEventsParams>(EMPTY_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingEvents(token);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load upcoming events.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const params: SearchEventsParams = {
        ...filters,
        fromDate: filters.fromDate
          ? new Date(filters.fromDate).toISOString()
          : undefined,
        toDate: filters.toDate
          ? new Date(filters.toDate).toISOString()
          : undefined,
      };
      const data = await searchUpcomingEvents(token, params);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to search events.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
    void loadUpcoming();
  }

  async function handleBookConfirm(eventId: string, tickets: number) {
    if (!token) return;
    const booking = await bookEventTickets(token, eventId, tickets);
    setSuccessMessage(
      `Booked ${booking.tickets} ticket(s) successfully (${formatCurrency(booking.totalPrice)}).`,
    );
    await loadUpcoming();
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Upcoming Events
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Discover upcoming live events, filter by category, venue, date, or
            price, and book seats instantly.
          </p>
        </section>

        <EventSearchBar
          filters={filters}
          onChange={setFilters}
          onSearch={handleSearch}
          onReset={handleResetFilters}
        />

        {successMessage && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="text-xs text-emerald-300 hover:underline"
            >
              Dismiss
            </button>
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
            Loading upcoming events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-base font-medium text-slate-200">
              No upcoming events found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Try adjusting your filters or check back when new events are
              published.
            </p>
          </div>
        ) : (
          <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={setSelectedEvent}
              />
            ))}
          </section>
        )}
      </main>

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
