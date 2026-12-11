import { useState } from 'react';
import {
  Activity,
  BarChart3,
  FileText,
  FolderKanban,
  LogOut,
  Menu,
  Orbit,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './Badges';

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: BarChart3 },
    { to: '/leads', label: 'Lead Dossiers', icon: FolderKanban },
    { to: '/reports', label: 'Exports & Reports', icon: FileText },
    ...(user?.role === 'ADMIN'
      ? [{ to: '/admin', label: 'Access & Taxonomy', icon: ShieldCheck }]
      : []),
  ];

  const pillClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D89B56] ${
      isActive
        ? 'border-[#D89B56] bg-[#FBF5E9] text-[#1B1714] shadow-sm'
        : 'border-transparent bg-transparent text-[#D7CFC0] hover:border-[#3A3129] hover:bg-[#241F1A] hover:text-[#FBF5E9]'
    }`;

  const initials =
    user?.name
      ?.split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'LS';

  return (
    <div className="min-h-screen text-[#1B1714] lg:flex">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#3A3129] bg-[#1B1714] px-4 py-3 text-[#FBF5E9] lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D89B56]/70 bg-[#241F1A] text-[#D89B56]">
              <Orbit className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-bold leading-tight text-[#FBF5E9]">
                LeadScope
              </p>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#D89B56]">
                BASIXERA TECH
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-[#3A3129] bg-[#241F1A] p-2 text-[#FBF5E9]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="mt-3 space-y-3 border-t border-[#3A3129] pt-3">
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={pillClass}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[#B8732A]" />
                      <span>{item.label}</span>
                    </span>
                  </NavLink>
                );
              })}
            </nav>
            {user && (
              <div className="flex items-center justify-between rounded-xl border border-[#3A3129] bg-[#241F1A] px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#FBF5E9]">{user.name}</span>
                  <RoleBadge role={user.role} />
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="font-mono text-[11px] font-semibold uppercase text-[#D97C6A]"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Desktop Smoked-Walnut Navigation Rail */}
      <aside className="hidden w-64 shrink-0 p-4 lg:block">
        <div className="sticky top-4 flex min-h-[calc(100vh-2rem)] flex-col justify-between rounded-2xl border border-[#3A3129] bg-[#1B1714] p-4 text-[#FBF5E9] shadow-lg">
          <div>
            {/* Brand Header */}
            <Link
              to="/dashboard"
              className="flex items-center gap-3 border-b border-[#3A3129] pb-4 pt-1"
            >
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                <span className="animate-tva-spin absolute inset-0 rounded-full border border-dashed border-[#D89B56]/55" />
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D89B56] bg-[#241F1A] text-[#D89B56]">
                  <Orbit className="h-5 w-5" />
                </div>
              </div>
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-[#FBF5E9]">
                  LeadScope
                </p>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#D89B56]">
                  BASIXERA TECH
                </p>
              </div>
            </Link>

            {/* Primary Navigation */}
            <div className="mt-5">
              <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#84755E]">
                Dossier Desk
              </p>
              <nav className="flex flex-col gap-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} className={pillClass}>
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-colors ${
                                isActive ? 'text-[#B8732A]' : 'text-[#A89E8E] group-hover:text-[#FBF5E9]'
                              }`}
                            />
                            <span>{item.label}</span>
                          </span>
                          {isActive && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#B8732A]" />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Bottom Operator Profile */}
          {user && (
            <div className="mt-6 space-y-2.5 border-t border-[#3A3129] pt-4">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#3A3129] bg-[#241F1A] p-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#B8732A] font-display text-xs font-bold text-[#FBF5E9]">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#FBF5E9]">{user.name}</p>
                  <p className="truncate font-mono text-[10px] text-[#A89E8E]">{user.email}</p>
                  <div className="mt-1">
                    <RoleBadge role={user.role} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#3A3129] bg-[#241F1A] px-3 py-2 font-mono text-[11px] font-semibold text-[#D7CFC0] transition hover:border-[#A64B3A] hover:text-[#FBF5E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D89B56]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
        <div className="border-b border-[#D4C5AA] bg-[#FBF5E9]/85 px-4 py-2 backdrop-blur-sm sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#5C4E3E]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#3F4D32]">
                <span className="h-2 w-2 rounded-full bg-[#5B6D49]" />
                Non-PII Public Business Channels
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#8C541A]">
                <Activity className="h-3.5 w-3.5" />
                <span className="font-medium">Live PostgreSQL • Prisma</span>
              </span>
              <Link
                to="/leads?new=true"
                className="inline-flex items-center gap-1 rounded-md border border-[#B8732A] bg-[#B8732A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FBF5E9] transition hover:bg-[#9D5F1F]"
              >
                <Plus className="h-3 w-3" />
                New Lead
              </Link>
            </div>
          </div>
        </div>

        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
