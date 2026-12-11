import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Archive, ArchiveRestore, ArrowRight, ChevronRight, ExternalLink, Pencil } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArchivedBadge,
  LeadStatusBadge,
  SampleDataBadge,
  SourceCite,
  STATUS_COLORS,
  VerificationBadge,
} from '../components/Badges';
import { LeadFormModal } from '../components/LeadFormModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  LEAD_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
  Lead,
  LeadActivityLog,
  LeadStatus,
  ServiceCategory,
  VerificationStatus,
} from '../types';

const STAGE_LABEL = Object.fromEntries(LEAD_STATUS_OPTIONS.map((o) => [o.value, o.label])) as Record<string, string>;

/** Plain-language history entries instead of raw action codes. */
function historyLabel(log: LeadActivityLog): string {
  const d = (log.details ?? {}) as Record<string, unknown>;
  switch (log.action) {
    case 'CREATED':
      return 'Added the lead';
    case 'IMPORTED':
      return 'Imported from CSV';
    case 'STATUS_CHANGED':
      return `Moved to ${STAGE_LABEL[String(d.to)] ?? 'a new stage'}`;
    case 'VERIFIED':
      return 'Verified the source';
    case 'FLAGGED_CORRECTION':
      return 'Flagged for correction';
    case 'NOTE_ADDED':
      return 'Added a research note';
    case 'ARCHIVED':
      return 'Archived';
    case 'RESTORED':
      return 'Restored';
    default:
      return typeof d.summary === 'string' ? d.summary : 'Edited details';
  }
}

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [lead, setLead] = useState<Lead | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [suitabilityReason, setSuitabilityReason] = useState('');
  const [verificationNeeded, setVerificationNeeded] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Review workflow state
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [nextLeadId, setNextLeadId] = useState<string | null>(null);

  const canReview = user?.role === 'REVIEWER' || user?.role === 'ADMIN';
  const canEdit =
    Boolean(lead) &&
    (canReview || (user?.role === 'RESEARCHER' && lead!.createdById === user.id && lead!.verificationStatus !== 'VERIFIED'));
  const canSubmit =
    Boolean(lead) &&
    (lead!.verificationStatus === 'UNVERIFIED' || lead!.verificationStatus === 'NEEDS_CORRECTION') &&
    (user?.role !== 'RESEARCHER' || lead!.createdById === user?.id);
  const canArchive = Boolean(lead) && (canReview || (user?.role === 'RESEARCHER' && lead!.createdById === user.id));

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [leadRes, catRes] = await Promise.all([api.getLead(id), api.getCategories()]);
      setLead(leadRes.lead);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this lead.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setReviewMessage(null);
    setNextLeadId(null);
    setFlagOpen(false);
    fetchDetail();
  }, [fetchDetail]);

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    if (!lead) return;
    if (
      nextStatus === 'NOT_RELEVANT' &&
      !window.confirm(`Mark ${lead.businessName} as not relevant? It leaves the active pipeline. You can change the stage back later.`)
    ) {
      return;
    }
    setError(null);
    setActionMessage(null);
    try {
      await api.updateLead(lead.id, { status: nextStatus });
      setActionMessage(`Stage changed to ${STAGE_LABEL[nextStatus] ?? nextStatus}.`);
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the stage. Try again.');
    }
  };

  /** The next lead still waiting for review, so a reviewer can keep going. */
  const findNextInQueue = async (currentId: string) => {
    try {
      const res = await api.getLeads({ pendingReview: true, limit: 10 });
      setNextLeadId(res.items.find((l) => l.id !== currentId)?.id ?? null);
    } catch {
      setNextLeadId(null);
    }
  };

  const handleVerify = async (verificationStatus: Exclude<VerificationStatus, 'UNVERIFIED'>, comment?: string) => {
    if (!lead) return;
    setError(null);
    setActionMessage(null);
    setReviewMessage(null);
    setReviewBusy(true);
    try {
      await api.verifyLead(lead.id, { verificationStatus, ...(comment ? { comment } : {}) });
      const label = VERIFICATION_STATUS_OPTIONS.find((o) => o.value === verificationStatus)?.label ?? verificationStatus;
      setReviewMessage(
        verificationStatus === 'NEEDS_CORRECTION'
          ? 'Flagged. The researcher will see your reason at the top of this lead.'
          : verificationStatus === 'VERIFIED'
          ? 'Verified.'
          : `Marked as ${label.toLowerCase()}.`
      );
      setFlagOpen(false);
      setFlagReason('');
      await Promise.all([fetchDetail(), findNextInQueue(lead.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update verification. Try again.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!lead) return;
    setError(null);
    setReviewMessage(null);
    setReviewBusy(true);
    try {
      await api.submitForReview(lead.id);
      setReviewMessage('Submitted. A reviewer will check the source next.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit for review. Try again.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!lead) return;
    setError(null);
    setActionMessage(null);
    try {
      await api.archiveLead(lead.id, !lead.isArchived);
      setActionMessage(lead.isArchived ? 'Lead restored.' : 'Lead archived. It still counts for duplicate checks.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not archive the lead. Try again.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSavingNote(true);
    setError(null);
    try {
      await api.addNote(lead.id, { suitabilityReason, verificationNeeded });
      setSuitabilityReason('');
      setVerificationNeeded('');
      setActionMessage('Note added.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the note. Try again.');
    } finally {
      setSavingNote(false);
    }
  };

  if (loading && !lead) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-5 w-40 animate-pulse rounded bg-line" />
        <div className="h-10 w-80 animate-pulse rounded bg-line" />
        <div className="h-72 animate-pulse rounded-xl bg-line/60" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="rounded-xl border border-bad/30 bg-bad-soft p-5 text-bad">
        {error || 'This lead could not be found.'}{' '}
        <Link to="/leads" className="font-medium underline">Back to leads</Link>
      </div>
    );
  }

  const stageIndex = Math.max(LEAD_STATUS_OPTIONS.findIndex((s) => s.value === lead.status), 0);
  const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const sourceTypeLabel = SOURCE_TYPE_OPTIONS.find((o) => o.value === lead.sourceType)?.label ?? lead.sourceType;
  const flag = lead.activityLogs?.find((l) => l.action === 'FLAGGED_CORRECTION');
  const flagText = flag?.details && typeof flag.details.comment === 'string' ? flag.details.comment : null;

  const channels = [
    { label: 'Public email', value: lead.publicContactEmail, href: lead.publicContactEmail ? `mailto:${lead.publicContactEmail}` : null },
    { label: 'Business phone', value: lead.publicPhone, href: lead.publicPhone ? `tel:${lead.publicPhone}` : null },
    { label: 'Contact page', value: lead.contactPageUrl, href: lead.contactPageUrl, external: true },
    { label: 'Company social', value: lead.publicSocialUrl, href: lead.publicSocialUrl, external: true },
  ];

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="mb-3 flex items-center gap-1 text-[13px] text-fg-muted" aria-label="Breadcrumb">
        <Link to="/leads" className="hover:text-fg">Leads</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="truncate text-fg">{lead.businessName}</span>
      </nav>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold leading-tight">{lead.businessName}</h1>
            {lead.isSampleData && <SampleDataBadge />}
            {lead.isArchived && <ArchivedBadge />}
          </div>
          <p className="mt-1 text-fg-muted">
            {lead.industry} · {lead.location}
            {lead.websiteUrl && (
              <>
                {' · '}
                <a href={lead.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
                  {lead.normalizedDomain || lead.websiteUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </>
            )}
          </p>
          <SourceCite name={lead.sourceName} url={lead.sourceUrl} date={lead.researchDate} className="mt-2" />
        </div>
        <div className="flex flex-wrap gap-2">
          {canArchive && (
            <button type="button" onClick={handleArchiveToggle} className="btn-secondary">
              {lead.isArchived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
              {lead.isArchived ? 'Restore' : 'Archive'}
            </button>
          )}
          {canEdit && (
            <button type="button" onClick={() => setEditOpen(true)} className="btn-primary">
              <Pencil className="h-4 w-4" />
              Edit lead
            </button>
          )}
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] text-bad">{error}</div>}
      {actionMessage && <div role="status" className="mb-4 rounded-lg border border-ok/30 bg-ok-soft px-4 py-3 text-[13px] text-ok">{actionMessage}</div>}

      {lead.verificationStatus === 'NEEDS_CORRECTION' && (
        <section role="alert" className="mb-6 flex flex-wrap items-start gap-3 rounded-xl border border-bad/30 bg-bad-soft px-5 py-4">
          <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-bad" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-fg">Needs correction{flag ? `: flagged by ${flag.actor.name}` : ''}</p>
            <p className="mt-1 text-fg">{flagText ?? 'No reason was recorded.'}</p>
            <p className="mt-1 text-[13px] text-fg-muted">Fix the details, then submit the lead for review again.</p>
          </div>
          {canSubmit && (
            <button type="button" onClick={handleSubmitForReview} disabled={reviewBusy} className="btn-primary">
              Submit for review
            </button>
          )}
        </section>
      )}

      {/* Stage stepper */}
      <section className="panel mb-6 px-5 py-4">
        <div className="mb-3 flex items-center justify-between text-[13px]">
          <span className="font-medium">Stage {stageIndex + 1} of {LEAD_STATUS_OPTIONS.length}</span>
          <LeadStatusBadge status={lead.status} />
        </div>
        <ol className="grid grid-cols-7 gap-2">
          {LEAD_STATUS_OPTIONS.map((opt, idx) => (
            <li key={opt.value} title={opt.label}>
              <div className="h-2 rounded-sm" style={{ background: idx <= stageIndex ? STATUS_COLORS[lead.status].hex : '#E2E5EA' }} />
              <p className={`mt-2 hidden truncate text-[12px] md:block ${idx === stageIndex ? 'font-medium text-fg' : 'text-fg-faint'}`}>{opt.label}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="panel">
            <div className="panel-header"><h2 className="panel-title">About this business</h2></div>
            <div className="space-y-4 px-5 py-4">
              <p className="leading-relaxed">{lead.description || <span className="text-fg-muted">No description recorded yet.</span>}</p>
              <div>
                <p className="mb-2 text-[13px] text-fg-muted">Possible service needs</p>
                <div className="flex flex-wrap gap-2">
                  {lead.serviceNeeds.length === 0 && <span className="text-[13px] text-fg-faint">None tagged yet</span>}
                  {lead.serviceNeeds.map((sn) => (
                    <Link
                      key={sn.id}
                      to={`/leads?serviceCategoryId=${sn.serviceCategory.id}`}
                      className="rounded-md bg-brand-soft px-2 py-1 text-[13px] font-medium text-brand-ink hover:bg-brand/15"
                    >
                      {sn.serviceCategory.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-1 border-t border-line sm:grid-cols-2">
              {channels.map((c, i) => (
                <div key={c.label} className={`border-line px-5 py-3 ${i % 2 === 0 ? 'sm:border-r' : ''} ${i < 2 ? 'border-b' : ''}`}>
                  <dt className="text-[12px] text-fg-muted">{c.label}</dt>
                  <dd className="mt-1 truncate text-[14px]">
                    {c.value && c.href ? (
                      <a href={c.href} target={c.external ? '_blank' : undefined} rel="noreferrer" className="text-brand hover:underline">{c.value}</a>
                    ) : (
                      <span className="text-fg-faint">Not listed</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Research notes */}
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Research notes</h2>
              <span className="text-[13px] text-fg-muted">{lead.researchNotes?.length ?? 0}</span>
            </div>
            <div className="divide-y divide-line">
              {lead.researchNotes && lead.researchNotes.length > 0 ? (
                lead.researchNotes.map((note) => (
                  <article key={note.id} className="px-5 py-4">
                    <p className="text-[13px]">
                      <span className="font-medium">{note.author.name}</span>
                      <span className="text-fg-muted"> · {new Date(note.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[12px] font-medium text-ok">Why it's a good prospect</p>
                        <p className="mt-1 text-[14px] leading-relaxed">{note.suitabilityReason}</p>
                      </div>
                      <div>
                        <p className="text-[12px] font-medium text-warn">Still to verify</p>
                        <p className="mt-1 text-[14px] leading-relaxed">{note.verificationNeeded}</p>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <p className="px-5 py-6 text-[13px] text-fg-muted">No notes yet. Record why this business fits and what still needs checking.</p>
              )}
            </div>
            <form onSubmit={handleAddNote} className="space-y-3 border-t border-line bg-paper/50 px-5 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="suit" className="field-label">Why it's a good prospect</label>
                  <textarea id="suit" required rows={3} value={suitabilityReason} onChange={(e) => setSuitabilityReason(e.target.value)} placeholder="e.g. Site isn't mobile-friendly and booking is by phone only" className="input" />
                </div>
                <div>
                  <label htmlFor="ver" className="field-label">Still to verify</label>
                  <textarea id="ver" required rows={3} value={verificationNeeded} onChange={(e) => setVerificationNeeded(e.target.value)} placeholder="e.g. Confirm the listed phone number is current" className="input" />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={savingNote} className="btn-primary">{savingNote ? 'Adding…' : 'Add note'}</button>
              </div>
            </form>
          </section>
        </div>

        {/* Side column: first on phones, so the decision isn't two screens down */}
        <div className="order-first space-y-6 lg:order-none">
          <section className="panel px-5 py-4">
            <label htmlFor="stage" className="panel-title block">Stage</label>
            <select id="stage" value={lead.status} onChange={(e) => handleStatusChange(e.target.value as LeadStatus)} className="input mt-2">
              {LEAD_STATUS_OPTIONS.map((opt) => {
                const locked = user?.role === 'RESEARCHER' && opt.value !== 'NEW' && opt.value !== 'RESEARCHING';
                return (
                  <option key={opt.value} value={opt.value} disabled={locked}>
                    {opt.label}{locked ? ' (reviewers only)' : ''}
                  </option>
                );
              })}
            </select>
            {user?.role === 'RESEARCHER' && <p className="field-hint">Researchers can set New or Researching. A reviewer moves it further.</p>}
          </section>

          <section className="panel px-5 py-4">
            <div className="flex items-center justify-between">
              <h2 className="panel-title">Verification</h2>
              <VerificationBadge status={lead.verificationStatus} />
            </div>
            {lead.verifiedBy && (
              <p className="mt-2 text-[13px] text-fg-muted">
                By {lead.verifiedBy.name}{lead.verifiedAt ? ` on ${fmtDate(lead.verifiedAt)}` : ''}
              </p>
            )}

            {canReview && (
              <>
                <p className="mt-4 text-[13px] text-fg-muted">Check the source before you decide</p>
                <SourceCite name={lead.sourceName} url={lead.sourceUrl} date={lead.researchDate} className="mt-1" />
                <div className="mt-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleVerify('VERIFIED')}
                    disabled={reviewBusy || lead.verificationStatus === 'VERIFIED'}
                    className="btn w-full bg-ok text-white hover:bg-ok/90"
                  >
                    {lead.verificationStatus === 'VERIFIED' ? 'Verified' : 'Mark verified'}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerify('PENDING_REVIEW')}
                      disabled={reviewBusy || lead.verificationStatus === 'PENDING_REVIEW'}
                      className="btn-secondary"
                    >
                      Send to review
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlagOpen((v) => !v)}
                      disabled={reviewBusy || lead.verificationStatus === 'NEEDS_CORRECTION'}
                      aria-expanded={flagOpen}
                      className="btn-danger"
                    >
                      Flag issue
                    </button>
                  </div>
                </div>
                {flagOpen && (
                  <form
                    className="mt-3 space-y-2 rounded-lg border border-bad/25 bg-bad-soft/50 p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleVerify('NEEDS_CORRECTION', flagReason.trim());
                    }}
                  >
                    <label htmlFor="flag-reason" className="field-label">What needs correcting?</label>
                    <textarea
                      id="flag-reason"
                      required
                      minLength={5}
                      rows={3}
                      autoFocus
                      value={flagReason}
                      onChange={(e) => setFlagReason(e.target.value)}
                      placeholder="e.g. Source link is a dead page; phone number doesn't match the website"
                      className="input"
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => { setFlagOpen(false); setFlagReason(''); }} className="btn-ghost">Cancel</button>
                      <button type="submit" disabled={reviewBusy || flagReason.trim().length < 5} className="btn bg-bad text-white hover:bg-bad/90">
                        Send flag
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {!canReview && (
              <p className="mt-2 text-[13px] text-fg-muted">
                {lead.verificationStatus === 'PENDING_REVIEW'
                  ? 'Waiting for a reviewer to check the source.'
                  : 'A reviewer confirms the source before a lead counts as verified.'}
              </p>
            )}
            {!canReview && canSubmit && lead.verificationStatus === 'UNVERIFIED' && (
              <button type="button" onClick={handleSubmitForReview} disabled={reviewBusy} className="btn-primary mt-3 w-full">
                Submit for review
              </button>
            )}

            {reviewMessage && (
              <div
                role="status"
                className={`mt-3 rounded-lg border px-3 py-2 text-[13px] ${
                  lead.verificationStatus === 'NEEDS_CORRECTION' ? 'border-line bg-paper text-fg' : 'border-ok/30 bg-ok-soft text-ok'
                }`}
              >
                <p>{reviewMessage}</p>
                {canReview &&
                  (nextLeadId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/leads/${nextLeadId}`)}
                      className="mt-1 inline-flex items-center gap-1 font-medium text-brand hover:underline"
                    >
                      Review next lead <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <p className="mt-1 text-fg-muted">Nothing else is waiting for review.</p>
                  ))}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-header"><h2 className="panel-title">Source</h2></div>
            <dl className="space-y-3 px-5 py-4 text-[14px]">
              <div><dt className="text-[12px] text-fg-muted">Found via</dt><dd>{lead.sourceName} <span className="text-fg-muted">({sourceTypeLabel})</span></dd></div>
              <div>
                <dt className="text-[12px] text-fg-muted">Source link</dt>
                <dd>
                  <a href={lead.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 break-all text-brand hover:underline">
                    {lead.sourceUrl}
                    <ExternalLink className="mt-1 h-3 w-3 shrink-0" />
                  </a>
                </dd>
              </div>
              <div><dt className="text-[12px] text-fg-muted">Research date</dt><dd>{fmtDate(lead.researchDate)}</dd></div>
              <div><dt className="text-[12px] text-fg-muted">Added by</dt><dd>{lead.createdBy.name}</dd></div>
            </dl>
          </section>

          <section className="panel">
            <div className="panel-header"><h2 className="panel-title">History</h2></div>
            <ol className="space-y-4 px-5 py-4">
              {lead.activityLogs?.map((log) => (
                <li key={log.id} className="relative pl-5 text-[13px]">
                  <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-line-strong" aria-hidden />
                  <p className="font-medium">{historyLabel(log)}</p>
                  {log.action === 'FLAGGED_CORRECTION' && typeof log.details?.comment === 'string' && (
                    <p className="text-[13px] text-fg">“{log.details.comment}”</p>
                  )}
                  <p className="text-[12px] text-fg-muted">
                    {log.actor.name} · {new Date(log.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <LeadFormModal open={editOpen} onClose={() => setEditOpen(false)} onSaved={() => fetchDetail()} categories={categories} initialLead={lead} />
    </div>
  );
}
