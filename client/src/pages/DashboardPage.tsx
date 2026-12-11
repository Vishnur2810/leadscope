import { useEffect, useState } from 'react';
import { ArrowRight, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LeadStatusBadge, STATUS_COLORS, VerificationBadge } from '../components/Badges';
import { PageHeader } from '../components/Layout';
import { api } from '../services/api';
import { DashboardData, Lead, LEAD_STATUS_OPTIONS, LeadActivityLog } from '../types';

const ACTION_LABELS: Record<string, string> = {
  CREATED: 'added',
  IMPORTED: 'imported',
  UPDATED: 'updated',
  STATUS_CHANGED: 'changed the stage of',
  VERIFIED: 'verified',
  FLAGGED_CORRECTION: 'flagged for correction',
  NOTE_ADDED: 'added a note to',
  ARCHIVED: 'archived',
  RESTORED: 'restored',
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function Kpi({ label, value, hint, to }: { label: string; value: number; hint?: string; to?: string }) {
  const body = (
    <>
      <p className="text-[13px] text-fg-muted">{label}</p>
      <p className="mt-1 text-[24px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-[12px] text-fg-faint">{hint}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="block px-5 py-4 transition-colors hover:bg-paper/60">
      {body}
    </Link>
  ) : (
    <div className="px-5 py-4">{body}</div>
  );
}

function ActivityItem({ log }: { log: LeadActivityLog }) {
  return (
    <li className="flex gap-3 py-3">
      <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-line-strong" aria-hidden />
      <div className="min-w-0 flex-1 text-[13px]">
        <p className="text-fg">
          <span className="font-medium">{log.actor.name}</span>{' '}
          <span className="text-fg-muted">{ACTION_LABELS[log.action] ?? log.action.toLowerCase()}</span>{' '}
          {log.lead ? (
            <Link to={`/leads/${log.lead.id}`} className="font-medium text-brand hover:underline">
              {log.lead.businessName}
            </Link>
          ) : null}
        </p>
        <p className="mt-1 text-[12px] text-fg-faint">{timeAgo(log.createdAt)}</p>
      </div>
    </li>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [queue, setQueue] = useState<Lead[]>([]);
  const [queueTotal, setQueueTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // The review queue uses the same query as the "Needs review" filter on Leads,
    // so the KPI, this table and its "View all" link always agree.
    Promise.all([api.getDashboard(), api.getLeads({ pendingReview: true, limit: 6 })])
      .then(([dash, queueRes]) => {
        setData(dash);
        setQueue(queueRes.items);
        setQueueTotal(queueRes.total);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-line" />
        <div className="h-24 animate-pulse rounded-xl bg-line/70" />
        <div className="h-64 animate-pulse rounded-xl bg-line/50" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-bad/30 bg-bad-soft p-4 text-[14px] text-bad">
        {error || 'Could not load the dashboard.'} Check that the API server is running, then reload.
      </div>
    );
  }

  const { kpis } = data;
  const total = data.byStatus.reduce((s, x) => s + x.count, 0);
  const categoryData = [...data.byServiceCategory].sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Live from the lead database, updated ${new Date(data.generatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
        actions={
          <>
            <Link to="/reports" className="btn-secondary">
              <FileText className="h-4 w-4" />
              Reports
            </Link>
            <Link to="/leads?new=true" className="btn-primary">
              <Plus className="h-4 w-4" />
              Add lead
            </Link>
          </>
        }
      />

      {/* KPI strip */}
      <section className="panel grid grid-cols-2 divide-line md:grid-cols-5 md:divide-x [&>*]:border-line max-md:[&>*:nth-child(-n+4)]:border-b max-md:[&>*:nth-child(odd)]:border-r max-md:[&>*:last-child]:col-span-2 max-md:[&>*:last-child]:border-r-0">
        <Kpi label="Active leads" value={kpis.totalActiveLeads} to="/leads" />
        <Kpi label="Verified" value={kpis.verifiedLeads} hint="Source checked by a reviewer" to="/leads?verificationStatus=VERIFIED" />
        <Kpi label="Needs review" value={queueTotal} hint="Not verified yet" to="/leads?pendingReview=true" />
        <Kpi label="Need correction" value={kpis.needsCorrectionLeads} hint="Flagged by a reviewer" to="/leads?verificationStatus=NEEDS_CORRECTION" />
        <Kpi label="Converted" value={kpis.convertedLeads} to="/leads?status=CONVERTED" />
      </section>

      {/* Pipeline: the one place the stage colours live */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Pipeline</h2>
            <p className="panel-sub">Where each active lead sits right now. Select a stage to see its leads.</p>
          </div>
          <span className="text-[13px] text-fg-muted">{total} leads</span>
        </div>
        <div className="px-5 py-5">
          <div className="flex h-4 w-full overflow-hidden rounded-md bg-paper" role="img" aria-label="Leads by pipeline stage">
            {data.byStatus.map(
              (s) =>
                s.count > 0 && (
                  <div
                    key={s.status}
                    style={{ width: `${(s.count / Math.max(total, 1)) * 100}%`, background: STATUS_COLORS[s.status].hex }}
                    className="h-full border-r-2 border-white last:border-r-0"
                  />
                )
            )}
          </div>
          <ol className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4 lg:grid-cols-7">
            {data.byStatus.map((s) => {
              const label = LEAD_STATUS_OPTIONS.find((o) => o.value === s.status)?.label ?? s.status;
              return (
                <li key={s.status}>
                  <Link to={`/leads?status=${s.status}`} className="-mx-2 block rounded-lg px-2 py-2 transition-colors hover:bg-paper">
                    <span className="flex items-center gap-2 text-[12px] text-fg-muted">
                      <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[s.status].dot}`} />
                      {label}
                    </span>
                    <span className="mt-1 block text-[16px] font-semibold tabular-nums">{s.count}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Leads by service category */}
        <section className="panel lg:col-span-3">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Leads by service need</h2>
              <p className="panel-sub">A lead can need more than one service</p>
            </div>
          </div>
          <div className="h-[280px] px-3 py-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="#EEF0F3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#626B7C' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={184} tick={{ fontSize: 13, fill: '#152033' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F5F6F8' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E2E5EA', fontSize: 13 }}
                  formatter={(v: number) => [`${v} leads`, 'Count']}
                />
                <Bar dataKey="count" fill="#AEB6C2" radius={[0, 4, 4, 0]} barSize={16}>
                  <LabelList dataKey="count" position="right" style={{ fontSize: 12, fill: '#525D6E' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recent activity */}
        <section className="panel lg:col-span-2">
          <div className="panel-header">
            <h2 className="panel-title">Recent research activity</h2>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-fg-muted">
              Nothing yet. Activity appears here as your team adds and reviews leads.
            </p>
          ) : (
            <ul className="max-h-[296px] divide-y divide-line overflow-y-auto px-5">
              {data.recentActivity.slice(0, 10).map((log) => (
                <ActivityItem key={log.id} log={log} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Review queue */}
      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Needs review</h2>
            <p className="panel-sub">
              {queueTotal > queue.length ? `Showing ${queue.length} of ${queueTotal} leads` : 'Leads whose source has not been verified yet'}
            </p>
          </div>
          <Link to="/leads?pendingReview=true" className="btn-ghost">
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {queue.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-fg-muted">Every lead has been reviewed</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th className="hidden md:table-cell">Industry</th>
                  <th>Stage</th>
                  <th>Verification</th>
                  <th className="hidden sm:table-cell">Researched</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <Link to={`/leads/${lead.id}`} className="font-medium text-fg hover:text-brand">
                        {lead.businessName}
                      </Link>
                      <p className="text-[12px] text-fg-muted">{lead.location}</p>
                    </td>
                    <td className="hidden text-fg-muted md:table-cell">{lead.industry}</td>
                    <td><LeadStatusBadge status={lead.status} /></td>
                    <td><VerificationBadge status={lead.verificationStatus} /></td>
                    <td className="hidden text-fg-muted sm:table-cell">
                      {new Date(lead.researchDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
