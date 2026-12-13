import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Plus,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../../shared/api/apiClient';
import { Navbar } from '../../../shared/components/Navbar';
import { PaginationControls } from '../../../shared/components/PaginationControls';
import type { PaginationMeta } from '../../../shared/types/pagination.types';
import {
  formatCategoryLabel,
  formatCurrency,
  formatLocalDateTime,
} from '../../../shared/utils/formatters';
import { useAuth } from '../../auth/context/AuthContext';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  updateEvent,
} from '../api/eventsApi';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventEditModal } from '../components/EventEditModal';
import {
  EVENT_CATEGORIES,
  type EventCategory,
  type EventItem,
  type UpdateEventPayload,
} from '../types/event.types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: '25',
  seatsAvailable: '50',
};

const ADMIN_EVENTS_PAGE_LIMIT = 10;

/** Admin management console for creating, updating, deleting events, and adding seats. */
export function AdminEventsPage() {
  const { token } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEvents = useCallback(
    async (targetPage: number) => {
      if (!token) return;
      setIsLoading(true);
      try {
        const data = await fetchUpcomingEvents(token, {
          page: targetPage,
          limit: ADMIN_EVENTS_PAGE_LIMIT,
        });
        setEvents(Array.isArray(data?.items) ? data.items : []);
        setMeta(data?.meta ?? null);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Unable to load events.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void loadEvents(page);
  }, [loadEvents, page]);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccess(null);

    if (!form.startsAt) {
      setError('Please select a valid event date and time.');
      return;
    }

    setIsSaving(true);
    try {
      const created = await createEvent(token, {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      });
      setForm(INITIAL_FORM);
      setSuccess(`Created event "${created.name}".`);
      await loadEvents(page);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to create event.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdate(eventId: string, payload: UpdateEventPayload) {
    if (!token) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);
    try {
      const updated = await updateEvent(token, eventId, payload);
      setEvents((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingEvent(null);
      setSuccess(`Updated event "${updated.name}".`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update event.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddSeats(eventId: string, seats: number) {
    if (!token) return;
    setError(null);
    setSuccess(null);

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await addEventSeats(token, eventId, seats);
      setEvents((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSeatsTarget(null);
      setSuccess(
        `Added ${seats} seats to "${updated.name}". Total available: ${updated.seatsAvailable}.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add seats.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(event: EventItem) {
    if (!token) return;
    setError(null);
    setSuccess(null);
    try {
      await deleteEvent(token, event.id);
      setSuccess(`Deleted event "${event.name}".`);
      const nextPage = events.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await loadEvents(nextPage);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete event.',
      );
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create new events, update details, add extra seats, or remove
            events while preserving existing booking history.
          </p>
        </div>

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{success}</span>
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

        <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
            <PlusCircle className="h-5 w-5 text-indigo-400" />
            Add New Event
          </h2>

          <form
            onSubmit={handleCreate}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label
                htmlFor="create-event-code"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Event code
              </label>
              <input
                id="create-event-code"
                type="text"
                required
                value={form.eventCode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, eventCode: e.target.value }))
                }
                placeholder="CONC-001"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="create-event-name"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Event name
              </label>
              <input
                id="create-event-name"
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Summer Music Festival"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="create-event-venue"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Venue
              </label>
              <input
                id="create-event-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, venue: e.target.value }))
                }
                placeholder="City Arena"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="create-event-category"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Category
              </label>
              <select
                id="create-event-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as EventCategory,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatCategoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="create-event-date"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Date &amp; time
              </label>
              <input
                id="create-event-date"
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startsAt: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="create-event-price"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Ticket price ($)
              </label>
              <input
                id="create-event-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, ticketPrice: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="create-event-seats"
                className="mb-1 block text-xs font-medium text-slate-400"
              >
                Initial seats
              </label>
              <input
                id="create-event-seats"
                type="number"
                min={0}
                step={1}
                required
                value={form.seatsAvailable}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    seatsAvailable: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Create Event
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Upcoming Events ({meta?.total ?? events.length})
          </h2>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
              No upcoming events yet. Create your first event above.
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {events.map((event) => (
                  <article
                    key={event.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-300">
                          {event.eventCode}
                        </span>
                        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                          {formatCategoryLabel(event.category)}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-white">
                        {event.name}
                      </h3>
                      <p className="text-sm text-slate-400">
                        {event.venue} &bull; {formatLocalDateTime(event.startsAt)}{' '}
                        &bull; {formatCurrency(event.ticketPrice)} &bull;{' '}
                        <span className="font-medium text-slate-200">
                          {event.seatsAvailable} seats left
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingEvent(event)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatsTarget(event)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <Plus className="h-4 w-4" />
                        Add Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(event)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <PaginationControls
                meta={meta}
                isLoading={isLoading}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      </main>

      {editingEvent && (
        <EventEditModal
          event={editingEvent}
          isSaving={isSaving}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdate}
        />
      )}

      {seatsTarget && (
        <AddSeatsModal
          event={seatsTarget}
          isSaving={isSaving}
          onClose={() => setSeatsTarget(null)}
          onSubmit={handleAddSeats}
        />
      )}
    </div>
  );
}
