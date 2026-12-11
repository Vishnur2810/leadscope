import { ArrowUpRight } from 'lucide-react';
import {
  LEAD_STATUS_OPTIONS,
  LeadStatus,
  Role,
  VERIFICATION_STATUS_OPTIONS,
  VerificationStatus,
} from '../types';

/**
 * Stage colours. They are the one place LeadScope spends colour: the dashboard
 * pipeline bar, and a small dot beside each stage name. Labels stay neutral text.
 */
export const STATUS_COLORS: Record<LeadStatus, { dot: string; hex: string }> = {
  NEW: { dot: 'bg-[#64748B]', hex: '#64748B' },
  RESEARCHING: { dot: 'bg-info', hex: '#2457A6' },
  REVIEWED: { dot: 'bg-violet', hex: '#6B4FA8' },
  CONTACTED: { dot: 'bg-brand', hex: '#0B6E69' },
  FOLLOW_UP_REQUIRED: { dot: 'bg-warn', hex: '#C47A12' },
  CONVERTED: { dot: 'bg-ok', hex: '#1F7A4D' },
  NOT_RELEVANT: { dot: 'bg-[#A3ABB8]', hex: '#A3ABB8' },
};

const VERIFICATION_MARK: Record<VerificationStatus, string> = {
  UNVERIFIED: 'border border-fg-faint bg-transparent',
  PENDING_REVIEW: 'bg-warn',
  VERIFIED: 'bg-ok',
  NEEDS_CORRECTION: 'bg-bad',
};

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Admin',
  REVIEWER: 'Reviewer',
  RESEARCHER: 'Researcher',
};

const labelBase = 'inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[13px] leading-5';

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const label = LEAD_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
  return (
    <span className={`${labelBase} text-fg`}>
      <span className={`h-2 w-2 rounded-full ${STATUS_COLORS[status].dot}`} aria-hidden />
      {label}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const label = VERIFICATION_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
  return (
    <span className={`${labelBase} ${status === 'NEEDS_CORRECTION' ? 'text-bad' : 'text-fg-muted'}`}>
      <span className={`h-2 w-2 rounded-sm ${VERIFICATION_MARK[status]}`} aria-hidden />
      {label}
    </span>
  );
}

export function RoleBadge({ role, onDark = false }: { role: Role; onDark?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[12px] font-medium leading-5 ${
        onDark ? 'bg-white/10 text-white/80' : 'bg-paper text-fg-muted'
      }`}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

export function SampleDataBadge() {
  return (
    <span className="shrink-0 text-[12px] text-fg-faint" title="Demo record created by the seed script">
      Sample data
    </span>
  );
}

export function ArchivedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md border border-line-strong px-2 py-0.5 text-[12px] font-medium leading-5 text-fg-muted">
      Archived
    </span>
  );
}

/**
 * LeadScope's signature: every lead keeps where it was found, so the source is
 * always written the same way: an arrow, the source name, the research date.
 */
export function SourceCite({
  name,
  url,
  date,
  meta,
  stacked = false,
  className = '',
}: {
  name: string;
  url: string;
  date: string;
  /** Extra text after the date, e.g. "2 notes" */
  meta?: string;
  /** Put the date on its own line (for narrow table cells) */
  stacked?: boolean;
  className?: string;
}) {
  const d = new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (stacked) {
    return (
      <div className={`min-w-0 ${className}`}>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          title={`Source: ${url}`}
          className="group flex min-w-0 items-center gap-1 text-[13px] text-fg hover:text-brand"
        >
          <ArrowUpRight className="h-3 w-3 shrink-0 text-brand" aria-hidden />
          <span className="line-clamp-2 underline decoration-line-strong underline-offset-4 group-hover:decoration-brand">{name}</span>
        </a>
        <p className="mt-1 pl-4 text-[12px] text-fg-faint">
          {d}
          {meta ? ` · ${meta}` : ''}
        </p>
      </div>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`Source: ${url}`}
      className={`group inline-flex min-w-0 items-baseline gap-1 text-[13px] text-fg-muted hover:text-brand ${className}`}
    >
      <ArrowUpRight className="h-3 w-3 shrink-0 self-center text-brand" aria-hidden />
      <span className="truncate underline decoration-line-strong underline-offset-4 group-hover:decoration-brand">{name}</span>
      <span className="shrink-0 text-fg-faint">· {d}</span>
    </a>
  );
}
