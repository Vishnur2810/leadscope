import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DuplicateMatch } from '../types';
import { ArchivedBadge, LeadStatusBadge, VerificationBadge } from './Badges';

interface Props {
  matches: DuplicateMatch[];
  confirmDuplicate: boolean;
  onConfirmChange: (checked: boolean) => void;
  showConfirmCheckbox?: boolean;
}

export function DuplicateWarningBanner({
  matches,
  confirmDuplicate,
  onConfirmChange,
  showConfirmCheckbox = true,
}: Props) {
  if (matches.length === 0) return null;

  return (
    <div className="rounded-lg border-2 border-[#B8732A] bg-[#B8732A]/10 p-4 text-[#1B1714]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B8732A]" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#8C541A]">
            TIMELINE VARIANCE // {matches.length} POSSIBLE DUPLICATE{matches.length > 1 ? 'S' : ''}
          </p>
          <p className="mt-0.5 text-xs text-[#4A4338]">
            Confirm this business is not already logged (including archived dossiers) before saving.
          </p>

          <ul className="mt-3 space-y-2">
            {matches.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#C9BFA8] bg-[#FAF6EE] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/leads/${m.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#2E5A88] underline hover:text-[#1B1714]"
                    >
                      {m.businessName}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <LeadStatusBadge status={m.status} />
                    <VerificationBadge status={m.verificationStatus} />
                    {m.isArchived && <ArchivedBadge />}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#6B6254]">
                    {m.matchReason} / {m.industry} / {m.location}
                  </p>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    m.confidence === 'HIGH'
                      ? 'border-[#A64B3A] bg-[#A64B3A]/15 text-[#823628]'
                      : 'border-[#B8732A] bg-[#B8732A]/15 text-[#8C541A]'
                  }`}
                >
                  {m.confidence} {Math.round(m.similarityScore * 100)}%
                </span>
              </li>
            ))}
          </ul>

          {showConfirmCheckbox && (
            <label className="mt-3 flex cursor-pointer items-center gap-2 font-mono text-xs font-semibold text-[#8C541A]">
              <input
                type="checkbox"
                checked={confirmDuplicate}
                onChange={(e) => onConfirmChange(e.target.checked)}
                className="h-4 w-4 accent-[#2E5A88]"
              />
              Confirm distinct branch or intentional entry.
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
