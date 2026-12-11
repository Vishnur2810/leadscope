import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Filter,
  Globe,
  Mail,
  Orbit,
  Phone,
  Share2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { DashboardData, Lead, LEAD_STATUS_OPTIONS } from '../types';

type QueueTab = 'ALL' | 'PENDING' | 'FLAGGED' | 'RESOLVED';

const STAGE_SHORT: Record<string, string> = {
  NEW: 'NEW',
  RESEARCHING: 'RESEARCH',
  REVIEWED: 'REVIEWED',
  CONTACTED: 'CONTACTED',
  FOLLOW_UP_REQUIRED: 'FOLLOW-UP',
  CONVERTED: 'CONVERTED',
  NOT_RELEVANT: 'ARCHIVED',
};

const ACTIVITY_VERB: Record<string, string> = {
  CREATED: 'logged',
  IMPORTED: 'imported',
  UPDATED: 'updated',
  STATUS_CHANGED: 'moved',
  VERIFIED: 'verified',
  FLAGGED_CORRECTION: 'flagged',
  NOTE_ADDED: 'annotated',
  ARCHIVED: 'archived',
  RESTORED: 'restored',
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

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [queueTab, setQueueTab] = useState<QueueTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getDashboard(), api.getLeads({ limit: 15 })])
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
        SYNCHRONIZING SACRED TIMELINE TELEMETRY...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 p-4 font-mono text-xs text-[#823628]">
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
    if (queueTab === 'PENDING') {
      return l.verificationStatus === 'UNVERIFIED' || l.verificationStatus === 'PENDING_REVIEW';
    }
    if (queueTab === 'FLAGGED') {
      return l.verificationStatus === 'NEEDS_CORRECTION';
    }
    if (queueTab === 'RESOLVED') {
      return l.verificationStatus === 'VERIFIED';
    }
    return true;
  });

  const activeLead =
    filteredLeads.find((l) => l.id === selectedId) ?? filteredLeads[0] ?? leads[0] ?? null;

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

  const nowStamp = new Date()
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    .toUpperCase();

  return (
    <div className="space-y-4">
      {/* TVA Sacred Timeline Console Header */}
      <section className="bureau-console tva-scanline animate-tva-fade-up relative px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3A3129] pb-2">
          <div className="flex items-center gap-2.5">
            <Orbit className="h-4 w-4 animate-tva-spin text-[#D89B56]" />
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D89B56]">
              SACRED TIMELINE // 7-STAGE LEAD PROGRESSION
            </p>
            <span className="hidden rounded border border-[#3A3129] bg-[#241F1A] px-2 py-0.5 font-mono text-[9px] text-[#84755E] xl:inline">
              SYS-REF: TVA-404-LS
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#A89E8E]">
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2 py-0.5">
              ACTIVE: <strong className="text-[#FBF5E9]">{data.kpis.totalActiveLeads}</strong>
            </span>
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2 py-0.5">
              VERIFIED: <strong className="text-[#9EC1B3]">{data.kpis.verifiedLeads}</strong>
            </span>
            <span className="rounded border border-[#3A3129] bg-[#241F1A] px-2 py-0.5">
              PENDING: <strong className="text-[#D89B56]">{data.kpis.pendingReviewLeads}</strong>
            </span>
            <span className="hidden sm:inline text-[#D89B56]">STABLE // {nowStamp}</span>
          </div>
        </div>

        {/* Unobstructed Branching SVG Sacred Timeline Ribbon */}
        <div className="mt-2.5 space-y-2">
          <div className="hidden lg:block">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 32"
              preserveAspectRatio="none"
              className="h-6 w-full"
            >
              <path d="M 55 16 L 945 16" stroke="#4A3F35" strokeWidth="2.5" fill="none" />
              <path
                d="M 355 16 C 395 16, 420 5, 480 5 L 640 5 C 700 5, 725 16, 765 16"
                stroke="#B8732A"
                strokeWidth="1.6"
                strokeDasharray="5 4"
                fill="none"
              />
              <path
                d="M 355 16 C 405 16, 435 27, 500 27 L 700 27 C 755 27, 785 16, 835 16"
                stroke="#789162"
                strokeWidth="1.6"
                strokeDasharray="4 4"
                fill="none"
              />
              <path
                d="M 55 16 L 945 16"
                stroke="#D89B56"
                strokeWidth="2"
                strokeDasharray="18 28"
                fill="none"
                className="tva-svg-flow"
              />
              {[70, 213, 356, 500, 643, 786, 929].map((cx) => (
                <g key={cx}>
                  <circle cx={cx} cy={16} r={5} fill="#1B1714" stroke="#D89B56" strokeWidth="1.8" />
                  <circle cx={cx} cy={16} r={2} fill="#D89B56" />
                </g>
              ))}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {stageNodes.map((node, idx) => (
              <Link
                key={node.status}
                to={`/leads?status=${node.status}`}
                style={{ animationDelay: `${idx * 40}ms` }}
                className="animate-tva-fade-up group relative z-10 flex flex-col items-start rounded-lg border border-[#3A3129] bg-[#241F1A]/95 px-2.5 py-1.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D89B56] hover:bg-[#2E2721]"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[9px] font-bold text-[#A89E8E]">{node.code}</span>
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    {node.count > 0 && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D89B56] opacity-45" />
                    )}
                    <span className="relative h-2 w-2 rounded-full border border-[#D89B56] bg-[#1B1714] group-hover:bg-[#D89B56]" />
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FBF5E9] group-hover:text-[#D89B56]">
                  {node.label}
                </p>
                <div className="mt-1 flex w-full items-center justify-between gap-1">
                  <span className="rounded border border-[#4A3F35] bg-[#1B1714] px-1.5 py-0.5 font-mono text-[9px] text-[#D7CFC0]">
                    {node.count} {node.count === 1 ? 'REC' : 'RECS'}
                  </span>
                  <span className="font-mono text-[9px] text-[#84755E]">{node.pct}%</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Two Physical Die-Cut Manila Folders (Matching Reference File Design) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT MANILA FOLDER: VERIFICATION QUEUE */}
        <section className="animate-tva-fade-up relative pt-7 lg:col-span-5">
          {/* Kraft Backing Sheet + Stepped Back Tabs */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 top-2 rounded-xl border border-[#8A7456] bg-[#CEB78E] shadow-sm"
          />
          <div
            aria-hidden="true"
            className="absolute right-14 top-0.5 h-4 w-20 rounded-t-md border border-[#8A7456] bg-[#B49B72]"
          />
          <div
            aria-hidden="true"
            className="absolute right-3 top-0.5 h-4 w-12 rounded-t-md border border-[#8A7456] bg-[#9E845C]"
          />

          {/* Die-Cut Front Folder Tab (Seamless with Front Sheet) */}
          <div className="relative z-20 -mb-[1px] inline-flex items-center whitespace-nowrap rounded-t-xl border border-b-0 border-[#8A7456] bg-[#FBF4E4] px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#1B1714]">
            VERIFICATION QUEUE // CURRENT TIMELINE BATCH
          </div>

          {/* Front Manila Folder Body */}
          <div className="relative z-10 flex flex-col rounded-b-xl rounded-tr-xl border border-[#8A7456] bg-[#FBF4E4] p-3.5 shadow-[0_4px_0_#BFA67E]">
            {/* Connected Trapezoid Sub-Tabs */}
            <div className="flex flex-wrap items-end gap-1 border-b border-[#BFA67E] pb-0 font-mono text-[10px] font-bold uppercase">
              {(
                [
                  { id: 'ALL', label: `ALL BATCHES (${leads.length})` },
                  { id: 'PENDING', label: `PENDING (${pendingCount})` },
                  { id: 'FLAGGED', label: `FLAGGED (${flaggedCount})` },
                  { id: 'RESOLVED', label: `VERIFIED (${resolvedCount})` },
                ] as { id: QueueTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueTab(tab.id)}
                  className={`-mb-[1px] rounded-t-lg border px-2.5 py-1.5 transition ${
                    queueTab === tab.id
                      ? 'border-[#8A7456] border-b-[#FBF4E4] bg-[#FBF4E4] text-[#1B1714]'
                      : 'border-[#C7B28E] bg-[#E8D8B9] text-[#5C4E3E] hover:bg-[#EFE2C8]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Queue Cards with Angled Rubber Stamps */}
            <div className="mt-3 max-h-[410px] space-y-2 overflow-y-auto pr-1">
              {filteredLeads.length === 0 ? (
                <div className="rounded-lg border border-[#C7B28E] bg-[#F2E7D0] p-6 text-center font-mono text-xs text-[#5C4E3E]">
                  No dossiers in this timeline batch.
                </div>
              ) : (
                filteredLeads.map((lead) => {
                  const isSelected = activeLead?.id === lead.id;
                  const score = computeCompleteness(lead);
                  const refCode = `LS-${lead.id.slice(0, 6).toUpperCase()}`;

                  const stampCfg =
                    lead.verificationStatus === 'VERIFIED'
                      ? {
                          label: 'VERIFIED',
                          cls: 'border-[#5B6D49] text-[#3F4D32] bg-[#5B6D49]/10',
                        }
                      : lead.verificationStatus === 'NEEDS_CORRECTION'
                      ? {
                          label: 'NEEDS CORRECTION',
                          cls: 'border-[#A64B3A] text-[#823628] bg-[#A64B3A]/10',
                        }
                      : lead.isSampleData && lead.verificationStatus === 'UNVERIFIED'
                      ? {
                          label: 'SAMPLE DATA',
                          cls: 'border-[#B8732A] text-[#8C541A] bg-[#B8732A]/10',
                        }
                      : {
                          label: 'PENDING AUDIT',
                          cls: 'border-[#B8732A] text-[#8C541A] bg-[#B8732A]/10',
                        };

                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedId(lead.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'border-[#B8732A] bg-[#F5E7CC] ring-1 ring-[#B8732A]'
                          : 'border-[#C7B28E] bg-[#FAF2E1] hover:border-[#8C541A] hover:bg-[#F6EBD4]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-[#1B1714]">
                          {lead.businessName}
                        </p>
                        <span className="mt-1 inline-block rounded border border-[#C7B28E] bg-[#EFE4CC] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#5C4E3E]">
                          {lead.industry}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 -rotate-6 rounded border-2 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider ${stampCfg.cls}`}
                      >
                        {stampCfg.label}
                      </span>

                      <div className="shrink-0 text-right font-mono">
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-[#1B1714]">
                          {lead.verificationStatus === 'NEEDS_CORRECTION' ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-[#A64B3A]" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#5B6D49]" />
                          )}
                          <span>{score}%</span>
                        </div>
                        <p className="text-[9px] uppercase text-[#6B5D4A]">RECORD: {refCode}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Bottom Manila Pagination & Filter Bar */}
            <div className="mt-3 flex items-center justify-between border-t border-[#C7B28E] pt-2.5 font-mono text-[10px]">
              <div className="flex items-center gap-1">
                <span className="rounded border border-[#8A7456] bg-[#EAE0CC] px-2 py-1 font-bold text-[#1B1714]">
                  1
                </span>
                <span className="px-1.5 text-[#6B5D4A]">
                  {filteredLeads.length} / {leads.length} RECORDS
                </span>
              </div>

              <Link
                to="/leads"
                className="inline-flex items-center gap-1.5 rounded border border-[#8A7456] bg-[#EFE4CC] px-2.5 py-1 font-semibold uppercase text-[#1B1714] hover:bg-[#E3D3B3]"
              >
                <Filter className="h-3 w-3 text-[#8C541A]" />
                FILTER &amp; DIRECTORY
              </Link>
            </div>
          </div>
        </section>

        {/* RIGHT MANILA FOLDER: CASE DOSSIER */}
        <section className="animate-tva-fade-up relative pt-7 lg:col-span-7">
          {/* Kraft Backing Sheet + Stepped Back Tabs */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 top-2 rounded-xl border border-[#8A7456] bg-[#CEB78E] shadow-sm"
          />
          <div
            aria-hidden="true"
            className="absolute right-20 top-0.5 h-4 w-24 rounded-t-md border border-[#8A7456] bg-[#B49B72]"
          />
          <div
            aria-hidden="true"
            className="absolute right-4 top-0.5 h-4 w-16 rounded-t-md border border-[#8A7456] bg-[#9E845C]"
          />

          {/* Die-Cut Front Folder Tab */}
          <div className="relative z-20 -mb-[1px] inline-flex items-center whitespace-nowrap rounded-t-xl border border-b-0 border-[#8A7456] bg-[#FBF4E4] px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#1B1714]">
            CASE DOSSIER: {activeLead ? activeLead.businessName : 'NONE SELECTED'}
          </div>

          {/* Front Manila Folder Body */}
          <div
            key={activeLead?.id ?? 'empty'}
            className="relative z-10 rounded-b-xl rounded-tr-xl border border-[#8A7456] bg-[#FBF4E4] p-4 shadow-[0_4px_0_#BFA67E]"
          >
            {!activeLead ? (
              <div className="py-16 text-center font-mono text-xs text-[#5C4E3E]">
                Select a dossier from the Verification Queue to inspect.
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Ref & Status Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C7B28E] pb-2 font-mono text-[11px] font-bold uppercase text-[#1B1714]">
                  <span>REF: TVA-LS-{activeLead.id.slice(0, 8).toUpperCase()}</span>
                  <span>
                    STATUS: {activeLead.status} / {activeLead.verificationStatus}
                  </span>
                </div>

                {/* Entity & Source URL Box */}
                <div className="rounded-lg border border-[#C7B28E] bg-[#F5ECD9] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 text-xs">
                      <p>
                        <span className="font-mono text-[11px] font-semibold text-[#5C4E3E]">
                          Entity:{' '}
                        </span>
                        <strong className="font-display text-sm text-[#1B1714]">
                          {activeLead.businessName}
                        </strong>
                      </p>
                      <p>
                        <span className="font-mono text-[11px] font-semibold text-[#5C4E3E]">
                          Industry:{' '}
                        </span>
                        <span className="font-medium text-[#1B1714]">{activeLead.industry}</span>
                      </p>
                    </div>

                    {activeLead.sourceUrl && (
                      <a
                        href={activeLead.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded border border-[#8A7456] bg-[#EAE0CC] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#1B1714] hover:border-[#1B1714]"
                      >
                        <Globe className="h-3 w-3 text-[#8C541A]" />
                        SOURCE URL: {activeLead.sourceName}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-3 border-t border-[#C7B28E] pt-2 font-mono text-[10px] uppercase text-[#4A3F32]">
                    <span>LOCATION: {activeLead.location}</span>
                    <span>//</span>
                    <span>RESEARCHED: {activeLead.researchDate.slice(0, 10)}</span>
                    <span>//</span>
                    <span>TYPE: {activeLead.sourceType}</span>
                    {activeLead.isSampleData && (
                      <>
                        <span>//</span>
                        <span className="font-bold text-[#8C541A]">SAMPLE DATA</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Public Business Channels & Registry Verification */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B1714]">
                    PUBLIC BUSINESS CHANNELS &amp; REGISTRY VERIFICATION
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center gap-2.5 rounded-lg border border-[#C7B28E] bg-[#F7EFE0] px-3 py-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C7B28E] bg-[#EAE0CC]">
                        <Mail className="h-3.5 w-3.5 text-[#5C4E3E]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-[#1B1714]">
                          Public Contact Email
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                          ({activeLead.publicContactEmail || 'Not listed'})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-lg border border-[#C7B28E] bg-[#F7EFE0] px-3 py-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C7B28E] bg-[#EAE0CC]">
                        <Phone className="h-3.5 w-3.5 text-[#5C4E3E]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-[#1B1714]">
                          Public Business Phone
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                          ({activeLead.publicPhone || 'Not listed'})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-lg border border-[#C7B28E] bg-[#F7EFE0] px-3 py-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C7B28E] bg-[#EAE0CC]">
                        <Building2 className="h-3.5 w-3.5 text-[#5C4E3E]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-[#1B1714]">
                          Official Contact Page
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                          ({activeLead.contactPageUrl || 'Not listed'})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-lg border border-[#C7B28E] bg-[#F7EFE0] px-3 py-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#C7B28E] bg-[#EAE0CC]">
                        <Share2 className="h-3.5 w-3.5 text-[#5C4E3E]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-[#1B1714]">
                          Public Social Channel
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#5C4E3E]">
                          ({activeLead.publicSocialUrl || 'Not listed'})
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Research Notes & Timeline Analysis — Divided 2-Column Ledger */}
                <div>
                  <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B1714]">
                    RESEARCH NOTES &amp; TIMELINE ANALYSIS
                  </p>
                  <div className="grid grid-cols-1 divide-y divide-[#C7B28E] rounded-lg border border-[#C7B28E] bg-[#F5ECD9] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                    <div className="p-3">
                      <p className="border-b border-[#C7B28E] pb-1 font-mono text-[10px] font-bold uppercase text-[#1B1714]">
                        PART I: SERVICE NEEDS &amp; OVERVIEW
                      </p>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#3D3326]">
                        {activeLead.description || 'No operational summary recorded yet.'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {activeLead.serviceNeeds.map((sn) => (
                          <span
                            key={sn.id}
                            className="rounded border border-[#BFA67E] bg-[#FBF4E4] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#1B1714]"
                          >
                            {sn.serviceCategory.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-3">
                      <p className="border-b border-[#C7B28E] pb-1 font-mono text-[10px] font-bold uppercase text-[#1B1714]">
                        PART II: SOURCE &amp; VERIFICATION AUDIT
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#3D3326]">
                        Attributed via <strong>{activeLead.sourceName}</strong> (
                        {activeLead.sourceType}). Current audit stamp:{' '}
                        <strong>{activeLead.verificationStatus}</strong>.
                      </p>
                      <p className="mt-1.5 font-mono text-[10px] text-[#5C4E3E]">
                        Recorded {activeLead._count?.researchNotes ?? 0} structured research note(s).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Bracketed TVA Action Bar + Angled Double-Border Stamp */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/leads/${activeLead.id}`}
                      className="rounded border border-[#8A7456] bg-[#EAE0CC] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[#1B1714] transition hover:bg-[#DFD0B2]"
                    >
                      [ INSPECT DOSSIER ]
                    </Link>
                    <Link
                      to="/leads?pendingReview=true"
                      className="rounded border border-[#8A7456] bg-[#EAE0CC] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[#1B1714] transition hover:bg-[#DFD0B2]"
                    >
                      [ RE-AUDIT QUEUE ]
                    </Link>
                    <Link
                      to="/reports"
                      className="rounded border border-[#8A7456] bg-[#EAE0CC] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[#1B1714] transition hover:bg-[#DFD0B2]"
                    >
                      [ EXPORT DOSSIER ]
                    </Link>
                  </div>

                  <div
                    className={`animate-tva-stamp rounded border-2 px-3 py-1 text-center font-mono leading-tight ${
                      activeLead.verificationStatus === 'VERIFIED'
                        ? 'border-[#5B6D49] bg-[#5B6D49]/10 text-[#3F4D32]'
                        : 'border-[#B8732A] bg-[#B8732A]/10 text-[#8C541A]'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold uppercase tracking-widest">
                      {activeLead.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING'}
                    </p>
                    <p className="text-[8px] font-bold uppercase tracking-wider">
                      FOR TIMELINE
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Assignment requirements: leads by service category + recent research activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* SERVICE CATEGORY LEDGER */}
        <section className="bureau-panel animate-tva-fade-up p-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#D4C5AA] pb-2">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1B1714]">
              SERVICE NEED LEDGER // LEADS BY CATEGORY
            </p>
            <span className="font-mono text-[10px] uppercase text-[#84755E]">A lead can carry several</span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {[...data.byServiceCategory]
              .sort((a, b) => b.count - a.count)
              .map((cat) => {
                const max = Math.max(...data.byServiceCategory.map((c) => c.count), 1);
                return (
                  <li key={cat.categoryId}>
                    <Link
                      to={`/leads?serviceCategoryId=${cat.categoryId}`}
                      className="group grid grid-cols-[minmax(0,11rem)_1fr_2.5rem] items-center gap-3"
                      title={`Show leads that need ${cat.name}`}
                    >
                      <span className="truncate text-xs font-semibold text-[#1B1714] group-hover:text-[#8C541A]">
                        {cat.name}
                      </span>
                      <span className="h-3 overflow-hidden rounded-sm border border-[#C7B79A] bg-[#EFE6D5]">
                        <span
                          className="block h-full bg-[#B8732A] transition-[width] duration-500"
                          style={{ width: `${(cat.count / max) * 100}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-[11px] font-bold text-[#8C541A]">
                        {cat.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>

        {/* RECENT ACTIVITY CHRONOLOGY */}
        <section className="bureau-console animate-tva-fade-up p-4 lg:col-span-5">
          <p className="border-b border-[#3A3129] pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#D89B56]">
            CHRONOLOGY FEED // RECENT RESEARCH ACTIVITY
          </p>
          {data.recentActivity.length === 0 ? (
            <p className="py-8 text-center font-mono text-[11px] uppercase text-[#84755E]">
              No research activity logged yet.
            </p>
          ) : (
            <ol className="mt-3 max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
              {data.recentActivity.slice(0, 8).map((log) => (
                <li key={log.id} className="border-l-2 border-[#B8732A] pl-3">
                  <p className="text-xs text-[#FBF5E9]">
                    <span className="font-semibold">{log.actor.name}</span>{' '}
                    <span className="text-[#A89E8E]">{ACTIVITY_VERB[log.action] ?? log.action.toLowerCase()}</span>{' '}
                    {log.lead && (
                      <Link to={`/leads/${log.lead.id}`} className="font-semibold text-[#D89B56] hover:underline">
                        {log.lead.businessName}
                      </Link>
                    )}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase text-[#84755E]">
                    {new Date(log.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
