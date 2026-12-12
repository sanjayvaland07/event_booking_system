import {
  CalendarDays,
  LogOut,
  Shield,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** Authenticated home shell displaying session info and role-based capabilities. */
export function DashboardPage() {
  const { user, isAdmin, logout } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white">
              <Ticket className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              EventPass
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-sm font-medium text-slate-200">
                {user.name}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                  isAdmin
                    ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {isAdmin ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <UserIcon className="h-3 w-3" />
                )}
                {user.role}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Authenticated Session
              </p>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                Welcome, {user.name}
              </h1>
              <p className="text-sm text-slate-400">
                Signed in as <span className="text-slate-200">{user.email}</span>{' '}
                with <span className="font-semibold text-white">{user.role}</span>{' '}
                access.
              </p>
            </div>
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide sm:hidden ${
                isAdmin
                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {user.role}
            </span>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <CalendarDays className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">Upcoming Events</h2>
            <p className="mt-1 text-sm text-slate-400">
              Browse concerts, conferences, sports, and theatre events once the
              Events API is connected.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Ticket className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">My Bookings</h2>
            <p className="mt-1 text-sm text-slate-400">
              View confirmed tickets and manage cancellations before event start
              times.
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                <Shield className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-white">
                Admin Controls
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Admin privileges active: create, update, and delete events or
                add available seats.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
