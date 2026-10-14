import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { HandCoins, HeartHandshake, LayoutDashboard, LogOut, Menu, ShieldCheck, UserRound, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useDocumentSync } from '../context/DocumentSyncContext';
import { COLLEGE } from '../lib/constants';
import { cx } from '../lib/utils';
import { Logo, ThemeToggle } from './brand';
import { Alert, Avatar, Button, ErrorState, Spinner } from './ui';

const NAV = {
  student: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/student/verification', label: 'Documents', icon: ShieldCheck },
    { to: '/student/needs', label: 'Financial needs', icon: HandCoins },
    { to: '/student/sponsors', label: 'My sponsors', icon: HeartHandshake },
    { to: '/student/profile', label: 'Profile', icon: UserRound },
  ],
  sponsor: [
    { to: '/sponsor', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/sponsor/students', label: 'Students', icon: Users },
    { to: '/sponsor/enrollments', label: 'My enrollments', icon: HeartHandshake },
    { to: '/sponsor/profile', label: 'Profile', icon: UserRound },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/verifications', label: 'Verifications', icon: ShieldCheck, countKey: 'verifications' },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/sponsorships', label: 'Sponsorships', icon: HeartHandshake },
  ],
};

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth();
  const { data } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const profile =
    role === 'student'
      ? data.students.find((s) => s.id === user.profileId)
      : role === 'sponsor'
        ? data.sponsors.find((s) => s.id === user.profileId)
        : user;

  const sync = useDocumentSync();
  const counts =
    role === 'admin' ? { verifications: sync.adminDocuments.filter((d) => d.status === 'pending').length } : {};

  const portalLabel = { student: 'Student portal', sponsor: 'Sponsor portal', admin: 'College admin' }[role];

  const items = NAV[role];
  const current = items.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen lg:flex">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-stone-900/30 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-beige-300/70 bg-beige-50/95 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 dark:border-stone-800 dark:bg-stone-950/95',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Sidebar"
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" aria-label="SponsVidya home">
            <Logo />
          </Link>
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-4">
          <span className="inline-flex rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-800 dark:bg-purple-500/15 dark:text-purple-300">
            {portalLabel}
          </span>
          <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">{COLLEGE.name}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {items.map(({ to, label, icon: Icon, end, countKey }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-purple-700 text-white shadow-sm dark:bg-purple-500 dark:text-stone-950'
                    : 'text-stone-700 hover:bg-stone-900/5 dark:text-stone-300 dark:hover:bg-white/5',
                )
              }
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {countKey && counts[countKey] > 0 && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                  {counts[countKey]}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-beige-300/70 p-3 dark:border-stone-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-beige-300/70 bg-beige-100/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-stone-800 dark:bg-stone-950/80">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-stone-700 hover:bg-stone-900/5 lg:hidden dark:text-stone-200 dark:hover:bg-white/5"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="flex-1 truncate font-semibold">{current?.label ?? 'Dashboard'}</p>
          <ThemeToggle />
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} size="sm" />
            <div className="hidden leading-tight sm:block">
              <p className="max-w-40 truncate text-sm font-medium">{user.name}</p>
              <p className="max-w-40 truncate text-xs text-stone-500 dark:text-stone-400">{user.email}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {sync.status === 'offline' && (
            <Alert
              tone="error"
              title="Document server unavailable"
              className="mb-5"
              action={
                <Button size="sm" variant="secondary" onClick={sync.refresh}>
                  Retry
                </Button>
              }
            >
              {sync.error} Verification statuses may be out of date.
            </Alert>
          )}
          {profile ? (
            <Outlet />
          ) : sync.status === 'loading' ? (
            <div className="flex justify-center py-24 text-stone-500" aria-busy="true">
              <Spinner className="h-8 w-8" />
            </div>
          ) : (
            <ErrorState
              title="We couldn't load your profile"
              description="Your account exists but its profile record is missing. Log out and sign in again, or contact the college scholarship cell."
              action={<Button onClick={handleLogout}>Log out</Button>}
            />
          )}
        </main>
      </div>
    </div>
  );
}
