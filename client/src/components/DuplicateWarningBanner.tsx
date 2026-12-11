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
    <div role="alert" className="rounded-lg border border-warn/35 bg-warn-soft p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-warn" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-fg">
            {matches.length === 1 ? 'This may already be in LeadScope' : `${matches.length} similar leads already exist`}
          </p>
          <p className="mt-1 text-[13px] text-fg-muted">Check before saving so the team doesn't research the same business twice. Archived leads count too.</p>

          <ul className="mt-3 divide-y divide-warn/15 overflow-hidden rounded-lg border border-warn/25 bg-white">
            {matches.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-[13px]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link to={`/leads/${m.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                      {m.businessName}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <LeadStatusBadge status={m.status} />
                    <VerificationBadge status={m.verificationStatus} />
                    {m.isArchived && <ArchivedBadge />}
                  </div>
                  <p className="mt-1 text-[12px] text-fg-muted">
                    {m.matchReason.replace(/normali[sz]ed /gi, '')} · {m.industry} · {m.location}
                  </p>
                </div>
                <span className={`text-[12px] font-medium ${m.confidence === 'HIGH' ? 'text-bad' : 'text-warn'}`}>
                  {Math.round(m.similarityScore * 100)}% match
                </span>
              </li>
            ))}
          </ul>

          {showConfirmCheckbox && (
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[14px] font-medium">
              <input type="checkbox" checked={confirmDuplicate} onChange={(e) => onConfirmChange(e.target.checked)} className="h-4 w-4 accent-brand" />
              It's a different business or branch. Save it anyway.
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
