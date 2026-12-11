import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { LogoMark } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const DEMO_PASSWORD = 'LeadScope2026!';

const DEMO_ACCOUNTS = [
  {
    role: 'Researcher',
    name: 'Meera Krishnan',
    email: 'researcher@basixeratech.demo',
    can: 'Adds leads, imports CSVs, writes research notes, submits leads for review',
  },
  {
    role: 'Reviewer',
    name: 'Karthik Nair',
    email: 'reviewer@basixeratech.demo',
    can: 'Verifies sources, flags issues, moves leads through every stage, archives',
  },
  {
    role: 'Admin',
    name: 'Ananya Rao',
    email: 'admin@basixeratech.demo',
    can: 'Everything above, plus team members and service categories',
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('reviewer@basixeratech.demo');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check the email and password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Sign-in form */}
      <div className="flex flex-col justify-between bg-white px-6 py-8 sm:px-12">
        <div className="flex items-center gap-3">
          <LogoMark />
          <span className="text-[16px] font-semibold">LeadScope</span>
        </div>

        <div className="mx-auto w-full max-w-sm py-12">
          <h1 className="text-[24px] font-semibold leading-tight">Sign in</h1>
          <p className="mt-2 text-fg-muted">Research, verify and prioritise business leads for BASIXERA TECH</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {error && (
              <div role="alert" className="rounded-lg border border-bad/30 bg-bad-soft px-3 py-3 text-[13px] text-bad">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="field-label">Work email</label>
              <input id="email" required type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input id="password" required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-[12px] text-fg-faint">Stores public business contact channels only. No personal data, no bulk messaging.</p>
      </div>

      {/* Demo accounts */}
      <div className="flex items-center bg-ink px-6 py-10 text-white sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <h2 className="text-[16px] font-semibold text-white">Demo accounts</h2>
          <p className="mt-2 text-[13px] text-white/60">
            Pick a role to fill the form. Each account uses the password{' '}
            <code className="rounded bg-white/10 px-2 py-1 font-mono text-[12px] text-white">{DEMO_PASSWORD}</code>
          </p>

          <ul className="mt-6 space-y-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const selected = email === acc.email;
              return (
                <li key={acc.email}>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(DEMO_PASSWORD);
                      setError(null);
                    }}
                    aria-pressed={selected}
                    className={`w-full rounded-xl border px-4 py-4 text-left transition-colors ${
                      selected ? 'border-brand bg-brand/15' : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[14px] font-semibold text-white">{acc.role}</span>
                      <span className="text-[12px] text-white/55">{acc.name}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-white/80">{acc.email}</p>
                    <p className="mt-1 text-[12px] text-white/55">{acc.can}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
