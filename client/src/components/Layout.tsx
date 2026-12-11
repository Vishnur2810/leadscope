import { useState } from 'react';
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings2,
  Users2,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './Badges';

/** The LeadScope mark: a target ring with a found point, drawn inline so it needs no asset. */
export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill="#0B6E69" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="4" fill="none" stroke="#fff" strokeWidth="1.6" />
      <circle cx="21.5" cy="10.5" r="2.4" fill="#fff" />
    </svg>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/leads', label: 'Leads', icon: Users2 },
    { to: '/reports', label: 'Reports', icon: FileText },
    ...(user?.role === 'ADMIN' ? [{ to: '/settings', label: 'Settings', icon: Settings2 }] : []),
  ];

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
      isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
    }`;

  const initials =
    user?.name
      ?.split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'LS';

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={navClass} onClick={() => setMobileOpen(false)}>
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const userBlock = user && (
    <div className="border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-1">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[13px] font-semibold text-white">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-white">{user.name}</p>
          <p className="truncate text-[12px] text-white/50">{user.email}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between px-1">
        <RoleBadge role={user.role} onDark />
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded px-2 py-1 text-[12px] text-white/60 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  const brand = (
    <Link to="/dashboard" className="flex items-center gap-3">
      <LogoMark />
      <div className="leading-tight">
        <p className="text-[16px] font-semibold text-white">LeadScope</p>
        <p className="text-[12px] text-white/50">BASIXERA TECH</p>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 bg-ink px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between">
          {brand}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {mobileOpen && (
          <div className="mt-4 space-y-4 pb-2">
            <Link
              to="/leads?new=true"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-[13px] font-medium text-white hover:bg-brand-hover"
            >
              <Plus className="h-4 w-4" />
              Add lead
            </Link>
            {nav}
            {userBlock}
          </div>
        )}
      </header>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between bg-ink px-3 py-5 lg:flex">
        <div className="space-y-6">
          <div className="px-2">{brand}</div>
          <Link
            to="/leads?new=true"
            className="mx-1 flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-[13px] font-medium text-white hover:bg-brand-hover"
          >
            <Plus className="h-4 w-4" />
            Add lead
          </Link>
          {nav}
        </div>
        {userBlock}
      </aside>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <main key={location.pathname} className="animate-enter mx-auto max-w-[1180px] px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Shared page heading: title + one-line description on the left, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold leading-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
