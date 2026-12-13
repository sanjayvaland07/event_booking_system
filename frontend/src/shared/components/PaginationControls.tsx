import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../types/pagination.types';

interface PaginationControlsProps {
  meta: PaginationMeta | null;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
}

function getVisiblePages(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: 5 }, (_, idx) => start + idx);
}

/** Accessible pagination bar with previous/next buttons and page number controls. */
export function PaginationControls({
  meta,
  isLoading = false,
  onPageChange,
}: PaginationControlsProps) {
  if (!meta || meta.total === 0) {
    return null;
  }

  const pages = getVisiblePages(meta.page, meta.totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3 sm:flex-row"
    >
      <p className="text-xs text-slate-400">
        Page <span className="font-semibold text-slate-200">{meta.page}</span>{' '}
        of{' '}
        <span className="font-semibold text-slate-200">{meta.totalPages}</span>{' '}
        &bull;{' '}
        <span className="font-semibold text-slate-200">{meta.total}</span> total
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isLoading || !meta.hasPreviousPage}
          onClick={() => onPageChange(meta.page - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>

        {pages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            disabled={isLoading || pageNumber === meta.page}
            aria-current={pageNumber === meta.page ? 'page' : undefined}
            onClick={() => onPageChange(pageNumber)}
            className={`min-w-8 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
              pageNumber === meta.page
                ? 'bg-indigo-600 text-white shadow'
                : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {pageNumber}
          </button>
        ))}

        <button
          type="button"
          disabled={isLoading || !meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
