import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { EventItem } from '../types/event.types';

interface AddSeatsModalProps {
  event: EventItem;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (eventId: string, seats: number) => Promise<void>;
}

/** Admin modal to increment available seats on an event. */
export function AddSeatsModal({
  event,
  isSaving,
  onClose,
  onSubmit,
}: AddSeatsModalProps) {
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await onSubmit(event.id, Number(seatsToAdd));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            Add Seats — {event.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="add-seats-input"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Seats to add
            </label>
            <input
              id="add-seats-input"
              type="number"
              min={1}
              step={1}
              required
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white"
            />
            <p className="mt-1 text-xs text-slate-400">
              Current seats available: {event.seatsAvailable}
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              Confirm Seats
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
