import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Filter,
  FolderOpen,
  Globe,
  Mail,
  Orbit,
  Phone,
  Search,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LeadStatusBadge, SampleDataBadge, VerificationBadge } from '../components/Badges';
import { api } from '../services/api';
import { DashboardData, Lead, LEAD_STATUS_OPTIONS, VerificationStatus } from '../types';

type QueueTab = 'ALL' | 'PENDING' | 'FLAGGED' | 'RESOLVED';

const STAGE_SHORT: Record<string, string> = {
  NEW: 'New',
  RESEARCHING: 'Researching',
  REVIEWED: 'Reviewed',
  CONTACTED: 'Contacted',
  FOLLOW_UP_REQUIRED: 'Follow-Up',
  CONVERTED: 'Converted',
  NOT_RELEVANT: 'Archived',
};

function computeCompleteness(lead: Lead): number {
  let score = 45;
  if (lead.websiteUrl) score += 12;
  if (lead.publicContactEmail) score += 12;
  if (lead.publicPhone) score += 10;
  if (lead.contactPageUrl) score += 8;
  if (lead.publicSocialUrl) score += 5;
  if (lead.serviceNeeds.length > 0) score += 8;
  return Math.min(score, 100);
}

function shortRef(id: string): string {
  return `LS-${id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;
}

function RubberStamp({ status }: { status: VerificationStatus }) {
  const cfg =
    status === 'VERIFIED'
      ? {
          label: 'VERIFIED',
          cls: 'border-[#4D633A] text-[#3F4D32] bg-[#5B6D49]/10',
        }
      : status === 'NEEDS_CORRECTION'
      ? {
          label: 'NEEDS CORRECTION',
          cls: 'border-[#A64B3A] text-[#823628] bg-[#A64B3A]/10',
        }
      : status === 'PENDING_REVIEW'
      ? {
          label: 'PENDING AUDIT',
          cls: 'border-[#B8732A] text-[#8C541A] bg-[#B8732A]/10',
        }
      : {
          label: 'UNVERIFIED',
          cls: 'border-[#84755E] text-[#5C4E3E] bg-[#E3D5BC]/50',
        };

  return (
    <span
      className={`inline-block -rotate-3 whitespace-nowrap rounded border-2 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [queueTab, setQueueTab] = useState<QueueTab>('ALL');
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePage, setQueuePage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getDashboard(), api.getLeads({ limit: 25 })])
      .then(([dash, leadsRes]) => {
        setData(dash);
        setLeads(leadsRes.items);
        if (leadsRes.items.length > 0) {
          setSelectedId(leadsRes.items[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-16 text-center font-mono text-xs uppercase tracking-widest text-[#5C4E3E]">
        Loading LeadScope dossier desk...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-[#A64B3A] bg-[#A64B3A]/10 p-4 font-mono text-xs text-[#823628]">
        {error || 'Telemetry unavailable.'}
      </div>
    );
  }

  const pendingCount = leads.filter(
    (l) => l.verificationStatus === 'UNVERIFIED' || l.verificationStatus === 'PENDING_REVIEW'
  ).length;
  const flaggedCount = leads.filter(
    (l) => l.verificationStatus === 'NEEDS_CORRECTION'
  ).length;
  const resolvedCount = leads.filter((l) => l.verificationStatus === 'VERIFIED').length;

  const filteredLeads = leads.filter((l) => {
    const matchesTab =
      queueTab === 'PENDING'
        ? l.verificationStatus === 'UNVERIFIED' || l.verificationStatus === 'PENDING_REVIEW'
        : queueTab === 'FLAGGED'
        ? l.verificationStatus === 'NEEDS_CORRECTION'
        : queueTab === 'RESOLVED'
        ? l.verificationStatus === 'VERIFIED'
        : true;
    const q = queueSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.businessName.toLowerCase().includes(q) ||
      l.industry.toLowerCase().includes(q) ||
      l.location.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(queuePage, totalPages - 1);
  const pagedLeads = filteredLeads.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const activeLead =
    filteredLeads.find((l) => l.id === selectedId) ?? pagedLeads[0] ?? leads[0] ?? null;

  const totalActive = Math.max(data.kpis.totalActiveLeads, 1);
  const stageNodes = data.byStatus.map((item, idx) => ({
    status: item.status,
    code: `0${idx + 1}`,
    label:
      STAGE_SHORT[item.status] ??
      LEAD_STATUS_OPTIONS.find((s) => s.value === item.status)?.label ??
      item.status,
    count: item.count,
    pct: Math.round((item.count / totalActive) * 100),
  }));

  const nowStamp = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-4">
      {/* LOKI TVA EXECUTIVE PIPELINE CONSOLE */}
      <section className="bureau-console tva-scanline animate-tva-fade-up relative px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3A3129] pb-3">
          <div className="flex items-center gap-2.5">
            <Orbit className="h-4 w-4 text-[#D89B56]" />
            <h1 className="font-display text-base font-bold tracking-tight text-[#FBF5E9]">
              Pipeline Progression
            </h1>
            <span className="hidden rounded border border-[#4A3F35] bg-[#241F1A] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#D89B56] sm:inline">
              7-Stage Live Timeline
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#A89E8E]">
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2.5 py-0.5">
              ACTIVE <strong className="text-[#FBF5E9]">{data.kpis.totalActiveLeads}</strong>
            </span>
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2.5 py-0.5">
              VERIFIED <strong className="text-[#9EC1B3]">{data.kpis.verifiedLeads}</strong>
            </span>
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2.5 py-0.5">
              PENDING <strong className="text-[#D89B56]">{data.kpis.pendingReviewLeads}</strong>
            </span>
            <span className="hidden pl-1 text-[#84755E] sm:inline">{nowStamp}</span>
          </div>
        </div>

        {/* Branching SVG Sacred Timeline Track + Clickable Stage Cards */}
        <div className="mt-3 space-y-2">
          <div className="hidden lg:block">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 30"
              preserveAspectRatio="none"
              className="h-6 w-full"
            >
              <path d="M 55 15 L 945 15" stroke="#4A3F35" strokeWidth="2" fill="none" />
              <path
                d="M 355 15 C 395 15, 420 5, 480 5 L 640 5 C 700 5, 725 15, 765 15"
                stroke="#B8732A"
                strokeWidth="1.4"
                strokeDasharray="5 4"
                fill="none"
                opacity="0.75"
              />
              <path
                d="M 355 15 C 405 15, 435 25, 500 25 L 700 25 C 755 25, 785 15, 835 15"
                stroke="#789162"
                strokeWidth="1.4"
                strokeDasharray="4 4"
                fill="none"
                opacity="0.75"
              />
              <path
                d="M 55 15 L 945 15"
                stroke="#D89B56"
                strokeWidth="1.8"
                strokeDasharray="18 28"
                fill="none"
                className="tva-svg-flow"
              />
              {[70, 213, 356, 500, 643, 786, 929].map((cx) => (
                <g key={cx}>
                  <circle cx={cx} cy={15} r={4.5} fill="#1B1714" stroke="#D89B56" strokeWidth="1.6" />
                  <circle cx={cx} cy={15} r={1.8} fill="#D89B56" />
                </g>
              ))}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {stageNodes.map((node, idx) => (
              <Link
                key={node.status}
                to={`/leads?status=${node.status}`}
                title={`Filter directory by ${node.label}`}
                style={{ animationDelay: `${idx * 35}ms` }}
                className="animate-tva-fade-up group flex flex-col rounded-xl border border-[#3A3129] bg-[#241F1A]/95 px-3 py-2 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D89B56] hover:bg-[#2E2721] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D89B56]"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[10px] text-[#84755E]">{node.code}</span>
                  <span className="font-mono text-[10px] text-[#A89E8E]">{node.pct}%</span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#FBF5E9] group-hover:text-[#D89B56]">
                  {node.label}
                </p>
                <p className="mt-1 font-mono text-[11px] font-bold text-[#D89B56]">
                  {node.count} {node.count === 1 ? 'lead' : 'leads'}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PHYSICAL MANILA DOSSIER WORKBENCH (50989.png + Commercial Usability) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT MANILA FOLDER: VERIFICATION QUEUE */}
        <section className="animate-tva-fade-up relative pt-7 lg:col-span-5">
          {/* Layered Kraft Folder Backing + Stepped Right Tabs */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 top-2 rounded-xl border border-[#B8A17A] bg-[#DECBA8] shadow-sm"
          />
          <div
            aria-hidden="true"
            className="absolute right-16 top-0.5 h-4 w-20 rounded-t-md border border-[#B8A17A] bg-[#CDB68E]"
          />
          <div
            aria-hidden="true"
            className="absolute right-4 top-0.5 h-4 w-12 rounded-t-md border border-[#B8A17A] bg-[#BFA579]"
          />

          {/* Seamless Die-Cut Folder Tab */}
          <div className="relative z-20 -mb-[1px] inline-flex items-center whitespace-nowrap rounded-t-xl border border-b-0 border-[#B8A17A] bg-[#FBF5E9] px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1B1714]">
            Verification Queue // Active Batch
          </div>

          <div className="relative z-10 flex flex-col rounded-b-xl rounded-tr-xl border border-[#B8A17A] bg-[#FBF5E9] p-3.5 shadow-md">
            {/* Folder Sub-Tabs + Clearable Search */}
            <div className="space-y-2 border-b border-[#D4C5AA] pb-2.5">
              <div className="flex flex-wrap items-end gap-1 border-b border-[#D4C5AA] font-mono text-[10px] font-semibold uppercase">
                {(
                  [
                    { id: 'ALL', label: `All (${leads.length})` },
                    { id: 'PENDING', label: `Pending (${pendingCount})` },
                    { id: 'FLAGGED', label: `Flagged (${flaggedCount})` },
                    { id: 'RESOLVED', label: `Verified (${resolvedCount})` },
                  ] as { id: QueueTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setQueueTab(tab.id);
                      setQueuePage(0);
                    }}
                    className={`-mb-[1px] rounded-t-lg border px-2.5 py-1.5 transition ${
                      queueTab === tab.id
                        ? 'border-[#B8A17A] border-b-[#FBF5E9] bg-[#FBF5E9] font-bold text-[#1B1714]'
                        : 'border-transparent bg-[#EFE6D5]/70 text-[#5C4E3E] hover:bg-[#EFE6D5] hover:text-[#1B1714]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#84755E]" />
                <input
                  value={queueSearch}
                  onChange={(e) => {
                    setQueueSearch(e.target.value);
                    setQueuePage(0);
                  }}
                  placeholder="Search company, industry, or city..."
                  className="bureau-input w-full py-1.5 pl-8 pr-7 text-xs"
                />
                {queueSearch && (
                  <button
                    type="button"
                    onClick={() => setQueueSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1.5 rounded p-0.5 text-[#84755E] hover:text-[#1B1714]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Tactile Queue Cards with Signature Rubber Stamps */}
            <div className="mt-2.5 space-y-2">
              {pagedLeads.length === 0 ? (
                <div className="rounded-lg border border-[#D4C5AA] bg-[#EFE6D5] p-6 text-center text-xs text-[#5C4E3E]">
                  No dossiers match the active filter.
                </div>
              ) : (
                pagedLeads.map((lead) => {
                  const isSelected = activeLead?.id === lead.id;
                  const score = computeCompleteness(lead);

                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedId(lead.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8732A] ${
                        isSelected
                          ? 'border-[#B8732A] bg-[#F2E5CD] shadow-sm ring-1 ring-[#B8732A]/40'
                          : 'border-[#D4C5AA] bg-[#FAF3E5] hover:border-[#B8732A]/70 hover:bg-[#F6ECDA]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-[13px] font-bold text-[#1B1714]">
                          {lead.businessName}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="inline-block truncate rounded border border-[#D4C5AA] bg-[#EFE6D5] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-[#5C4E3E]">
                            {lead.industry} // {lead.location.split(',')[0]}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 px-1">
                        <RubberStamp status={lead.verificationStatus} />
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#3F4D32]">
                          {lead.verificationStatus === 'NEEDS_CORRECTION' ? (
                            <AlertTriangle className="h-3 w-3 text-[#A64B3A]" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 text-[#5B6D49]" />
                          )}
                          {score}%
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#84755E]">
                          {shortRef(lead.id)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Interactive Folder Footer: Pagination + Filter Link */}
            <div className="mt-3 flex items-center justify-between border-t border-[#D4C5AA] pt-2.5">
              <div className="flex items-center gap-1 font-mono text-[11px] text-[#5C4E3E]">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setQueuePage((p) => Math.max(0, p - 1))}
                  className="rounded border border-[#C7B28E] bg-[#FAF3E5] p-1 text-[#5C4E3E] transition hover:border-[#8C541A] disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-semibold">
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setQueuePage((p) => Math.min(totalPages - 1, p + 1))}
                  className="rounded border border-[#C7B28E] bg-[#FAF3E5] p-1 text-[#5C4E3E] transition hover:border-[#8C541A] disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <span className="ml-1 text-[10px] text-[#84755E]">
                  ({filteredLeads.length} records)
                </span>
              </div>

              <Link
                to="/leads"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8A17A] bg-[#EFE6D5] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#1B1714] transition hover:border-[#8C541A] hover:bg-[#E6D9C2]"
              >
                <Filter className="h-3 w-3 text-[#8C541A]" />
                Full Directory
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>

        {/* RIGHT MANILA FOLDER: CASE DOSSIER */}
        <section className="animate-tva-fade-up relative pt-7 lg:col-span-7">
          {/* Layered Kraft Folder Backing + Stepped Right Tabs */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 top-2 rounded-xl border border-[#B8A17A] bg-[#DECBA8] shadow-sm"
          />
          <div
            aria-hidden="true"
            className="absolute right-20 top-0.5 h-4 w-24 rounded-t-md border border-[#B8A17A] bg-[#CDB68E]"
          />
          <div
            aria-hidden="true"
            className="absolute right-4 top-0.5 h-4 w-16 rounded-t-md border border-[#B8A17A] bg-[#BFA579]"
          />

          {/* Seamless Die-Cut Folder Tab */}
          <div className="relative z-20 -mb-[1px] inline-flex items-center whitespace-nowrap rounded-t-xl border border-b-0 border-[#B8A17A] bg-[#FBF5E9] px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1B1714]">
            Case Dossier: {activeLead ? activeLead.businessName : 'None Selected'}
          </div>

          <div
            key={activeLead?.id ?? 'empty'}
            className="relative z-10 rounded-b-xl rounded-tr-xl border border-[#B8A17A] bg-[#FBF5E9] p-4 shadow-md"
          >
            {!activeLead ? (
              <div className="py-16 text-center text-xs text-[#5C4E3E]">
                Select a dossier from the Verification Queue to inspect its details.
              </div>
            ) : (
              <div className="space-y-3">
                {/* Top Archival Reference Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4C5AA] pb-2 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold uppercase tracking-wider text-[#5C4E3E]">
                      REF: {shortRef(activeLead.id)}
                    </span>
                    <LeadStatusBadge status={activeLead.status} />
                    <VerificationBadge status={activeLead.verificationStatus} />
                    {activeLead.isSampleData && <SampleDataBadge />}
                  </div>
                  <span className="font-semibold uppercase tracking-wider text-[#5C4E3E]">
                    Completeness: {computeCompleteness(activeLead)}%
                  </span>
                </div>

                {/* Entity Card + Archival Metadata Strip */}
                <div className="rounded-xl border border-[#D4C5AA] bg-[#F4EAD6]/85 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase text-[#84755E]">
                          Entity:
                        </span>
                        <h2 className="font-display text-base font-bold text-[#1B1714]">
                          {activeLead.businessName}
                        </h2>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5C4E3E]">
                        <span className="font-mono text-[10px] uppercase text-[#84755E]">
                          Sector:{' '}
                        </span>
                        {activeLead.industry} • {activeLead.location}
                      </p>
                    </div>

                    {activeLead.sourceUrl && (
                      <a
                        href={activeLead.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8A17A] bg-[#FBF5E9] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#8C541A] shadow-sm transition hover:border-[#8C541A] hover:bg-[#FAF0DD]"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{activeLead.sourceName}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#D4C5AA] pt-2 font-mono text-[10px] uppercase tracking-wide text-[#5C4E3E]">
                    <span>RESEARCHED: {activeLead.researchDate.slice(0, 10)}</span>
                    <span className="text-[#B8A17A]">//</span>
                    <span>SOURCE: {activeLead.sourceType.replace(/_/g, ' ')}</span>
                    <span className="text-[#B8A17A]">//</span>
                    <span>NOTES: {activeLead._count?.researchNotes ?? 0}</span>
                  </div>
                </div>

                {/* Interactive Public Business Channels (2x2 Grid) */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C4E3E]">
                    Public Business Channels
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <a
                      href={
                        activeLead.publicContactEmail
                          ? `mailto:${activeLead.publicContactEmail}`
                          : undefined
                      }
                      className={`group flex items-center justify-between gap-2 rounded-lg border border-[#D4C5AA] bg-[#FAF3E5] px-3 py-2 transition ${
                        activeLead.publicContactEmail
                          ? 'hover:border-[#B8732A] hover:bg-[#F5EBD7]'
                          : 'pointer-events-none opacity-75'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Mail className="h-4 w-4 shrink-0 text-[#8C541A]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#1B1714]">
                            Public Contact Email
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                            {activeLead.publicContactEmail || 'Not listed'}
                          </p>
                        </div>
                      </div>
                      {activeLead.publicContactEmail && (
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#84755E] opacity-0 transition group-hover:opacity-100" />
                      )}
                    </a>

                    <a
                      href={activeLead.publicPhone ? `tel:${activeLead.publicPhone}` : undefined}
                      className={`group flex items-center justify-between gap-2 rounded-lg border border-[#D4C5AA] bg-[#FAF3E5] px-3 py-2 transition ${
                        activeLead.publicPhone
                          ? 'hover:border-[#5B6D49] hover:bg-[#F5EBD7]'
                          : 'pointer-events-none opacity-75'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Phone className="h-4 w-4 shrink-0 text-[#5B6D49]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#1B1714]">
                            Public Business Phone
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                            {activeLead.publicPhone || 'Not listed'}
                          </p>
                        </div>
                      </div>
                      {activeLead.publicPhone && (
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#84755E] opacity-0 transition group-hover:opacity-100" />
                      )}
                    </a>

                    <a
                      href={activeLead.contactPageUrl || undefined}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex items-center justify-between gap-2 rounded-lg border border-[#D4C5AA] bg-[#FAF3E5] px-3 py-2 transition ${
                        activeLead.contactPageUrl
                          ? 'hover:border-[#B8732A] hover:bg-[#F5EBD7]'
                          : 'pointer-events-none opacity-75'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Building2 className="h-4 w-4 shrink-0 text-[#B8732A]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#1B1714]">
                            Official Contact Page
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#8C541A]">
                            {activeLead.contactPageUrl || 'Not listed'}
                          </p>
                        </div>
                      </div>
                      {activeLead.contactPageUrl && (
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#84755E] opacity-0 transition group-hover:opacity-100" />
                      )}
                    </a>

                    <a
                      href={activeLead.publicSocialUrl || undefined}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex items-center justify-between gap-2 rounded-lg border border-[#D4C5AA] bg-[#FAF3E5] px-3 py-2 transition ${
                        activeLead.publicSocialUrl
                          ? 'hover:border-[#6B5876] hover:bg-[#F5EBD7]'
                          : 'pointer-events-none opacity-75'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Share2 className="h-4 w-4 shrink-0 text-[#6B5876]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#1B1714]">
                            Public Social Channel
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#8C541A]">
                            {activeLead.publicSocialUrl || 'Not listed'}
                          </p>
                        </div>
                      </div>
                      {activeLead.publicSocialUrl && (
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#84755E] opacity-0 transition group-hover:opacity-100" />
                      )}
                    </a>
                  </div>
                </div>

                {/* Part I & Part II Research Notes Ledger */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C4E3E]">
                    Research Notes &amp; Pipeline Analysis
                  </p>
                  <div className="grid grid-cols-1 divide-y divide-[#D4C5AA] rounded-xl border border-[#D4C5AA] bg-[#F4EAD6]/75 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                    <div className="p-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C4E3E]">
                        Part I: Service Needs &amp; Overview
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#3D3326]">
                        {activeLead.description || 'No operational summary recorded yet.'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeLead.serviceNeeds.map((sn) => (
                          <Link
                            key={sn.id}
                            to={`/leads?category=${sn.serviceCategory.id}`}
                            className="rounded border border-[#C7B28E] bg-[#FBF5E9] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1B1714] transition hover:border-[#B8732A] hover:text-[#8C541A]"
                          >
                            {sn.serviceCategory.name}
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="p-3">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C4E3E]">
                        Part II: Source &amp; Audit Verification
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#3D3326]">
                        Attributed to <strong>{activeLead.sourceName}</strong> (
                        {activeLead.sourceType.replace(/_/g, ' ')}). Non-PII public channel check
                        logged for BASIXERA TECH outreach.
                      </p>
                      <p className="mt-1.5 font-mono text-[10px] text-[#5C4E3E]">
                        {activeLead._count?.researchNotes ?? 0} research note(s) on file.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Bar + Tilted Double-Bordered Verification Stamp */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/leads/${activeLead.id}`}
                      className="bureau-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Inspect Full Dossier
                    </Link>
                    <Link
                      to="/leads?pendingReview=true"
                      className="bureau-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#5B6D49]" />
                      Audit Queue
                    </Link>
                    <Link
                      to="/reports"
                      className="bureau-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
                    >
                      <Download className="h-3.5 w-3.5 text-[#8C541A]" />
                      Export Dossier
                    </Link>
                  </div>

                  <div
                    className={`animate-tva-stamp -rotate-3 rounded-lg border-2 px-3 py-1 text-center font-mono leading-tight shadow-sm ${
                      activeLead.verificationStatus === 'VERIFIED'
                        ? 'border-[#4D633A] bg-[#5B6D49]/12 text-[#3F4D32]'
                        : activeLead.verificationStatus === 'NEEDS_CORRECTION'
                        ? 'border-[#A64B3A] bg-[#A64B3A]/12 text-[#823628]'
                        : 'border-[#B8732A] bg-[#B8732A]/12 text-[#8C541A]'
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-widest">
                      {activeLead.verificationStatus === 'VERIFIED'
                        ? 'VERIFIED'
                        : activeLead.verificationStatus === 'NEEDS_CORRECTION'
                        ? 'FLAGGED'
                        : 'PENDING'}
                    </p>
                    <p className="text-[8px] font-semibold uppercase tracking-widest opacity-85">
                      {activeLead.verificationStatus === 'VERIFIED'
                        ? 'FOR PIPELINE'
                        : 'AUDIT QUEUE'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
