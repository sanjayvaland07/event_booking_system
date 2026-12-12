import {
  CalendarDays,
  LogOut,
  Shield,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/context/AuthContext';

/** Top navigation bar shared across authenticated views. */
export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  if (!user) {
    return null;
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow shadow-indigo-500/30">
              <Ticket className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              EventPass
            </span>
          </NavLink>

          <nav className="flex items-center gap-1.5" aria-label="Main navigation">
            <NavLink to="/" end className={linkClass}>
              <CalendarDays className="h-4 w-4" />
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                <Shield className="h-4 w-4" />
                Manage Events
              </NavLink>
            )}
          </nav>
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
  );
}
