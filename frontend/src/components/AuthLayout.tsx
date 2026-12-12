import { CalendarCheck2, ShieldCheck, Ticket } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  mode: 'login' | 'register';
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Shared responsive split-screen layout for Login and Register pages. */
export function AuthLayout({
  mode,
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Showcase panel */}
      <aside className="relative hidden lg:flex lg:w-5/12 xl:w-1/2 flex-col justify-between overflow-hidden border-r border-slate-800/80 bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-950 p-12">
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
            <Ticket className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            EventPass
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            Live Event Ticketing Platform
          </span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Book unforgettable live experiences in seconds.
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            One unified portal for attendees to discover upcoming concerts,
            conferences, and sports — and for admins to manage events and seat
            inventory.
          </p>

          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-3">
              <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
              <p className="text-sm text-slate-300">
                Real-time seat availability and instant booking confirmation.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <p className="text-sm text-slate-300">
                Role-aware JWT authentication for both standard users and
                administrators.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Event Ticket Booking System &bull; Secure JWT Session
        </p>
      </aside>

      {/* Auth card panel */}
      <main className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white">
              <Ticket className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              EventPass
            </span>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-7 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-950/80 p-1 border border-slate-800">
              <Link
                to="/login"
                className={`rounded-lg py-2 text-center text-sm font-medium transition ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className={`rounded-lg py-2 text-center text-sm font-medium transition ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </Link>
            </div>

            <div className="mb-6 space-y-1">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                {title}
              </h2>
              <p className="text-sm text-slate-400">{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
