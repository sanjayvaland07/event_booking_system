import { CalendarDays, MapPin, Ticket, XCircle } from 'lucide-react';
import {
  formatCurrency,
  formatLocalDateTime,
} from '../../../shared/utils/formatters';
import type { BookingItem } from '../types/booking.types';

interface BookingCardProps {
  booking: BookingItem;
  isCancelling: boolean;
  onCancel: (bookingId: string) => void;
}

/** Card rendering a single user booking with status, deleted-event label, and cancel action. */
export function BookingCard({
  booking,
  isCancelling,
  onCancel,
}: BookingCardProps) {
  const event = booking.event;
  const isEventRemoved = Boolean(event?.deletedAt);
  const eventHasStarted = event
    ? new Date(event.startsAt) <= new Date()
    : true;
  const canCancel = booking.status === 'confirmed' && !eventHasStarted;

  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
              booking.status === 'confirmed'
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border border-slate-600 bg-slate-800 text-slate-300'
            }`}
          >
            {booking.status}
          </span>

          {event && (
            <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-300">
              {event.eventCode}
            </span>
          )}

          {isEventRemoved && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
              Event removed
            </span>
          )}
        </div>

        <h2 className="text-lg font-semibold text-white">
          {event ? event.name : 'Event removed'}
        </h2>

        {event && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-500" />
              {event.venue}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-slate-500" />
              {formatLocalDateTime(event.startsAt)}
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Ticket className="h-3.5 w-3.5" />
            {booking.tickets} ticket(s) &times; {formatCurrency(booking.unitPrice)}
          </span>
          <span>Booked: {formatLocalDateTime(booking.bookedAt)}</span>
          {booking.cancelledAt && (
            <span>Cancelled: {formatLocalDateTime(booking.cancelledAt)}</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-400">Total</p>
          <p className="text-xl font-bold text-white">
            {formatCurrency(booking.totalPrice)}
          </p>
        </div>

        {canCancel && (
          <button
            type="button"
            disabled={isCancelling}
            onClick={() => onCancel(booking.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
          >
            <XCircle className="h-4 w-4" />
            {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}
      </div>
    </article>
  );
}
