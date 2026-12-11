import React, { useState } from 'react';
import { ArrowRight, Lock, Orbit, ShieldCheck } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    code: 'CLR-01',
    role: 'RESEARCHER',
    name: 'Meera Krishnan',
    email: 'researcher@basixeratech.demo',
    permissions: 'Create leads, import CSVs, log notes, advance New & Researching stages',
    accent: 'border-l-4 border-l-[#2E5A88]',
  },
  {
    code: 'CLR-02',
    role: 'REVIEWER',
    name: 'Karthik Nair',
    email: 'reviewer@basixeratech.demo',
    permissions: 'Verify or flag leads, manage all 7 pipeline stages, archive and restore',
    accent: 'border-l-4 border-l-[#4B7465]',
  },
  {
    code: 'CLR-03',
    role: 'ADMIN',
    name: 'Ananya Rao',
    email: 'admin@basixeratech.demo',
    permissions: 'Full bureau control including operator roles and service taxonomy',
    accent: 'border-l-4 border-l-[#B8732A]',
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('reviewer@basixeratech.demo');
  const [password, setPassword] = useState('LeadScope2026!');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('LeadScope2026!');
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        {/* Left: Chrono-Orbital Access Gate */}
        <div className="bureau-panel flex flex-col justify-between p-8">
          <div>
            <div className="flex items-center justify-between border-b border-[#D7CFC0] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#B8732A] bg-[#1B1714] text-[#D89B56]">
                  <Orbit className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C541A]">
                    BASIXERA TECH
                  </p>
                  <p className="font-display text-2xl font-bold tracking-tight text-[#1B1714]">
                    LeadScope
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#2E5A88]/40 bg-[#2E5A88]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase text-[#23476C]">
                UNIT // 02
              </span>
            </div>

            <h1 className="mt-6 font-display text-xl font-bold text-[#1B1714]">
              Bureau Sign In
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#5E5649]">
              Ethical B2B lead discovery, source verification, and enquiry intelligence.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-3.5 py-2.5 font-mono text-xs text-[#823628]">
                  {error}
                </div>
              )}

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4A4338]">
                  Operator Email
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bureau-input mt-1 w-full px-3 py-2 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4A4338]">
                  Passkey
                </label>
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bureau-input mt-1 w-full px-3 py-2 font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bureau-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                {submitting ? 'Authorizing...' : 'Enter Bureau'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          <p className="mt-6 border-t border-[#D7CFC0] pt-3 font-mono text-[10px] uppercase tracking-wider text-[#7A7162]">
            STRICT BOUNDARY // NON-PII PUBLIC BUSINESS CHANNELS ONLY
          </p>
        </div>

        {/* Right: Smoked Walnut Clearance Folder */}
        <div className="bureau-console p-8">
          <div className="flex items-center gap-2 text-[#D89B56]">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em]">
              RBAC Clearance Profiles
            </span>
          </div>
          <h2 className="mt-2 font-display text-lg font-bold text-[#FAF6EE]">
            Select Demo Operator
          </h2>
          <p className="mt-1 text-xs text-[#BFB5A4]">
            Click a clearance card to fill credentials (password:{' '}
            <code className="rounded border border-[#4A3F35] bg-[#26201B] px-1.5 py-0.5 text-[#D89B56]">
              LeadScope2026!
            </code>
            ).
          </p>

          <div className="mt-5 space-y-3">
            {DEMO_ACCOUNTS.map((acc) => {
              const selected = email === acc.email;
              return (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickFill(acc.email)}
                  className={`w-full rounded-lg border p-4 text-left transition ${acc.accent} ${
                    selected
                      ? 'border-[#B8732A] bg-[#2C251F]'
                      : 'border-[#3A3129] bg-[#221D19] hover:border-[#6B5E51]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-semibold text-[#D89B56]">
                      {acc.code} // {acc.role}
                    </span>
                    <span className="text-[#E9E4D8]">{acc.name}</span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-[#FAF6EE]">{acc.email}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#A89E8E]">
                    {acc.permissions}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
