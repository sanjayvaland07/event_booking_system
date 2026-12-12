import { Loader2 } from 'lucide-react';

interface PageLoaderProps {
  message?: string;
}

/** Full-screen fallback spinner shown while lazy-loaded routes or sessions load. */
export function PageLoader({ message = 'Loading...' }: PageLoaderProps) {
  return (
    <div
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-950 text-sm text-slate-400"
    >
      <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
      <span>{message}</span>
    </div>
  );
}
