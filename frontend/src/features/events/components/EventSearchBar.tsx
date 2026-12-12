import { RotateCcw, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { formatCategoryLabel } from '../../../shared/utils/formatters';
import {
  EVENT_CATEGORIES,
  type SearchEventsParams,
} from '../types/event.types';

interface EventSearchBarProps {
  filters: SearchEventsParams;
  onChange: (next: SearchEventsParams) => void;
  onSearch: (e: FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}

/** Multi-criteria search and filter bar for upcoming events. */
export function EventSearchBar({
  filters,
  onChange,
  onSearch,
  onReset,
}: EventSearchBarProps) {
  return (
    <form
      onSubmit={onSearch}
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="search-name"
            className="mb-1 block text-xs font-medium text-slate-400"
          >
            Search by event name
          </label>
          <input
            id="search-name"
            type="text"
            value={filters.name ?? ''}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            placeholder="e.g. Rock, Summit"
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="search-venue"
            className="mb-1 block text-xs font-medium text-slate-400"
          >
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            value={filters.venue ?? ''}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
            placeholder="e.g. Grand Hall"
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="search-category"
            className="mb-1 block text-xs font-medium text-slate-400"
          >
            Category
          </label>
          <select
            id="search-category"
            value={filters.category ?? ''}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {formatCategoryLabel(cat)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="search-min-price"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Min price
            </label>
            <input
              id="search-min-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, minPrice: e.target.value })
              }
              placeholder="0"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label
              htmlFor="search-max-price"
              className="mb-1 block text-xs font-medium text-slate-400"
            >
              Max price
            </label>
            <input
              id="search-max-price"
              type="number"
              min={0}
              step="0.01"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, maxPrice: e.target.value })
              }
              placeholder="500"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="search-from-date"
            className="mb-1 block text-xs font-medium text-slate-400"
          >
            From date
          </label>
          <input
            id="search-from-date"
            type="datetime-local"
            value={filters.fromDate ?? ''}
            onChange={(e) =>
              onChange({ ...filters, fromDate: e.target.value })
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label
            htmlFor="search-to-date"
            className="mb-1 block text-xs font-medium text-slate-400"
          >
            To date
          </label>
          <input
            id="search-to-date"
            type="datetime-local"
            value={filters.toDate ?? ''}
            onChange={(e) => onChange({ ...filters, toDate: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <Search className="h-4 w-4" />
            Apply Filters
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
