import { useState } from 'react';
import {
  Activity,
  BarChart3,
  FileText,
  FolderKanban,
  LogOut,
  Menu,
  Orbit,
  Radio,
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
    { to: '/dashboard', code: '01', label: 'Dashboard', icon: BarChart3 },
    { to: '/leads', code: '02', label: 'Lead Dossiers', icon: FolderKanban },
    { to: '/reports', code: '03', label: 'Exports & Reports', icon: FileText },
    ...(user?.role === 'ADMIN'
      ? [{ to: '/admin', code: '04', label: 'Clearance', icon: ShieldCheck }]
      : []),
  ];

  const pillClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center justify-between rounded-full border px-3.5 py-2.5 text-xs font-semibold transition-all duration-150 ${
      isActive
        ? 'border-[#D89B56] bg-[#FBF5E9] text-[#1B1714] shadow-sm translate-x-0.5'
        : 'border-[#3A3129] bg-[#241F1A] text-[#D7CFC0] hover:border-[#B8732A] hover:text-[#FBF5E9] hover:translate-x-0.5'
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
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#D89B56] bg-[#241F1A] text-[#D89B56]">
              <Orbit className="h-5 w-5 animate-tva-spin" />
            </div>
            <div>
              <p className="font-display text-base font-bold leading-tight text-[#FBF5E9]">
                LEADSCOPE
              </p>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#D89B56]">
                UNIT // TVA-404-LS
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-full border border-[#3A3129] bg-[#241F1A] p-2 text-[#FBF5E9]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="mt-3 space-y-3 border-t border-[#3A3129] pt-3">
            <nav className="flex flex-col gap-2">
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
                    <span className="font-mono text-[10px] opacity-60">{item.code}</span>
                  </NavLink>
                );
              })}
            </nav>
            {user && (
              <div className="flex items-center justify-between rounded-2xl border border-[#3A3129] bg-[#241F1A] px-3 py-2.5">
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

      {/* Desktop Left Sidebar Menu in Loki TVA Smoked-Walnut & Amber Palette */}
      <aside className="hidden w-64 shrink-0 p-4 lg:block">
        <div className="sticky top-4 flex min-h-[calc(100vh-2rem)] flex-col justify-between rounded-3xl border border-[#3A3129] bg-[#1B1714] p-4 text-[#FBF5E9] shadow-lg">
          <div>
            {/* TVA Rotating Orbital Crest */}
            <Link
              to="/dashboard"
              className="flex flex-col items-center border-b border-[#3A3129] pb-5 pt-2 text-center"
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <span className="animate-tva-spin absolute inset-0 rounded-full border border-dashed border-[#D89B56]/60" />
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#D89B56] bg-[#241F1A] text-[#D89B56] shadow-inner">
                  <Orbit className="h-6 w-6" />
                </div>
              </div>
              <p className="mt-3 font-display text-lg font-bold tracking-[0.14em] text-[#FBF5E9]">
                LEADSCOPE
              </p>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D89B56]">
                BY BASIXERA TECH
              </p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#3A3129] bg-[#241F1A] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#A89E8E]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#5B6D49]" />
                UNIT // TVA-404-LS
              </span>
            </Link>

            {/* Capsule Navigation Pills */}
            <div className="mt-4">
              <p className="mb-2 px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#7A6A55]">
                NAVIGATION // SECTORS
              </p>
              <nav className="flex flex-col gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={item.to} to={item.to} className={pillClass}>
                      {({ isActive }) => (
                        <>
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                                isActive ? 'text-[#B8732A]' : 'text-[#A89E8E]'
                              }`}
                            />
                            <span>{item.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            {isActive && (
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#B8732A]" />
                            )}
                            <span
                              className={`font-mono text-[10px] ${
                                isActive ? 'text-[#8C541A]' : 'text-[#7A6A55]'
                              }`}
                            >
                              {item.code}
                            </span>
                          </span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Bottom Operator Capsule */}
          {user && (
            <div className="mt-6 space-y-2.5 border-t border-[#3A3129] pt-4">
              <div className="rounded-2xl border border-[#3A3129] bg-[#241F1A] p-3">
                <div className="flex items-center justify-between border-b border-[#3A3129] pb-2 font-mono text-[9px] uppercase tracking-wider text-[#A89E8E]">
                  <span className="inline-flex items-center gap-1 text-[#9EC1B3]">
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    SESSION ACTIVE
                  </span>
                  <span>CLEARANCE</span>
                </div>
                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D89B56]/50 bg-[#B8732A] font-display text-xs font-bold text-[#FBF5E9]">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#FBF5E9]">{user.name}</p>
                    <p className="truncate font-mono text-[9.5px] text-[#A89E8E]">{user.email}</p>
                    <div className="mt-1">
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#3A3129] bg-[#241F1A] px-3 py-2 font-mono text-[11px] font-semibold uppercase text-[#D7CFC0] transition hover:border-[#A64B3A] hover:bg-[#2A201D] hover:text-[#FBF5E9]"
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
        <div className="border-b border-[#C7B79A] bg-[#FBF5E9]/80 px-4 py-1.5 backdrop-blur-sm sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#5C4E3E]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#8C541A]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#5B6D49]" />
                TVA // CHRONOLOGY UNIT
              </span>
              <span className="hidden sm:inline text-[#B5A180]">|</span>
              <span>NON-PII PUBLIC BUSINESS CHANNELS</span>
            </div>
            <div className="flex items-center gap-3 text-[#8C541A]">
              <span className="hidden md:inline text-[#5C4E3E]">CHRONO-STABILITY: 99.8%</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Activity className="h-3 w-3" />
                LIVE POSTGRESQL + PRISMA
              </span>
            </div>
          </div>
        </div>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
