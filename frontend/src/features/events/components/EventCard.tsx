import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import {
  formatCategoryLabel,
  formatCurrency,
  formatLocalDateTime,
} from '../../../shared/utils/formatters';
import type { EventItem } from '../types/event.types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

/** Card displaying an upcoming event with localized time, price, and Book action. */
export function EventCard({ event, onBook }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = new Date(event.startsAt) <= new Date();
  const isDisabled = isSoldOut || hasStarted;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 transition hover:border-slate-700">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-lg bg-slate-800 px-2.5 py-0.5 text-xs font-mono font-medium text-slate-300">
            {event.eventCode}
          </span>
          <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
            {formatCategoryLabel(event.category)}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-white">{event.name}</h2>

        <div className="space-y-1.5 text-sm text-slate-400">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-500" />
            <span>{formatLocalDateTime(event.startsAt)}</span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <p className="text-lg font-bold text-white">
            {formatCurrency(event.ticketPrice)}
          </p>
          <p
            className={`text-xs ${
              isSoldOut ? 'text-rose-400' : 'text-slate-400'
            }`}
          >
            {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
        >
          <Ticket className="h-4 w-4" />
          {hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
