import { LEAD_STATUS_OPTIONS, LeadStatus, Role, VerificationStatus } from '../types';

const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: 'bg-[#9A6B2F]/14 text-[#734D1D] border-[#9A6B2F]/45',
  RESEARCHING: 'bg-[#6B5876]/12 text-[#54435E] border-[#6B5876]/40',
  REVIEWED: 'bg-[#5B6D49]/14 text-[#3F4D32] border-[#5B6D49]/45',
  CONTACTED: 'bg-[#B8732A]/16 text-[#8C541A] border-[#B8732A]/50',
  FOLLOW_UP_REQUIRED: 'bg-[#A64B3A]/14 text-[#823628] border-[#A64B3A]/45',
  CONVERTED: 'bg-[#5B6D49] text-[#FBF5E9] border-[#3F4D32]',
  NOT_RELEVANT: 'bg-[#E3D5BC] text-[#5C4E3E] border-[#B5A180]',
};

const VERIFICATION_STYLES: Record<VerificationStatus, { label: string; cls: string }> = {
  UNVERIFIED: {
    label: 'UNVERIFIED',
    cls: 'bg-[#EAE0CC] text-[#5C4E3E] border-[#B5A180]',
  },
  PENDING_REVIEW: {
    label: 'PENDING AUDIT',
    cls: 'bg-[#B8732A]/16 text-[#8C541A] border-[#B8732A]',
  },
  VERIFIED: {
    label: 'VERIFIED',
    cls: 'bg-[#5B6D49]/16 text-[#3F4D32] border-[#5B6D49] border-2 font-bold',
  },
  NEEDS_CORRECTION: {
    label: 'NEEDS CORRECTION',
    cls: 'bg-[#A64B3A]/15 text-[#823628] border-[#A64B3A] border-2 font-bold',
  },
};

const ROLE_STYLES: Record<Role, string> = {
  ADMIN: 'bg-[#A64B3A]/22 text-[#FBF5E9] border-[#D97C6A]',
  REVIEWER: 'bg-[#5B6D49]/30 text-[#FBF5E9] border-[#96AA80]',
  RESEARCHER: 'bg-[#B8732A]/25 text-[#FBF5E9] border-[#D89B56]',
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const label = (LEAD_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status).toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${STATUS_STYLES[status]}`}
    >
      {label}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const cfg = VERIFICATION_STYLES[status];
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  );
}

export function SampleDataBadge() {
  return (
    <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded border border-dashed border-[#B8732A] bg-[#B8732A]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C541A]">
      SAMPLE DATA
    </span>
  );
}

export function ArchivedBadge() {
  return (
    <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded border border-[#7A6A55] bg-[#E3D5BC] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4A3F32]">
      ARCHIVED
    </span>
  );
}
