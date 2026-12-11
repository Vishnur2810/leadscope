import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MessageSquarePlus,
  Phone,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArchivedBadge,
  LeadStatusBadge,
  SampleDataBadge,
  VerificationBadge,
} from '../components/Badges';
import { LeadFormModal } from '../components/LeadFormModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  LEAD_STATUS_OPTIONS,
  Lead,
  LeadStatus,
  ServiceCategory,
  VerificationStatus,
} from '../types';

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [lead, setLead] = useState<Lead | null>(null);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [suitabilityReason, setSuitabilityReason] = useState('');
  const [verificationNeeded, setVerificationNeeded] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Review workflow: flag with a reason, submit for review, continue to the next lead
  const navigate = useNavigate();
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [nextLeadId, setNextLeadId] = useState<string | null>(null);

  const canReview = user?.role === 'REVIEWER' || user?.role === 'ADMIN';
  const canEdit =
    Boolean(lead) &&
    (canReview ||
      (user?.role === 'RESEARCHER' &&
        lead!.createdById === user.id &&
        lead!.verificationStatus !== 'VERIFIED'));
  const canSubmit =
    Boolean(lead) &&
    (lead!.verificationStatus === 'UNVERIFIED' || lead!.verificationStatus === 'NEEDS_CORRECTION') &&
    (user?.role !== 'RESEARCHER' || lead!.createdById === user?.id);
  const canArchive =
    Boolean(lead) && (canReview || (user?.role === 'RESEARCHER' && lead!.createdById === user.id));

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [leadRes, catRes] = await Promise.all([api.getLead(id), api.getCategories()]);
      setLead(leadRes.lead);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lead details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setFlagOpen(false);
    setFlagReason('');
    setNextLeadId(null);
    fetchDetail();
  }, [fetchDetail]);

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    if (!lead) return;
    if (
      nextStatus === 'NOT_RELEVANT' &&
      !window.confirm(`Mark ${lead.businessName} as Not Relevant? It leaves the active pipeline. You can change the stage back later.`)
    ) {
      return;
    }
    setError(null);
    setActionMessage(null);
    try {
      await api.updateLead(lead.id, { status: nextStatus });
      setActionMessage(`Pipeline status updated to ${nextStatus}.`);
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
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
    setReviewBusy(true);
    try {
      await api.verifyLead(lead.id, { verificationStatus, ...(comment ? { comment } : {}) });
      setActionMessage(
        verificationStatus === 'NEEDS_CORRECTION'
          ? 'Flag filed. The researcher sees your reason at the top of this dossier.'
          : verificationStatus === 'VERIFIED'
          ? 'Verification stamp committed.'
          : 'Dossier returned to the review queue.'
      );
      setFlagOpen(false);
      setFlagReason('');
      await Promise.all([fetchDetail(), findNextInQueue(lead.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!lead) return;
    setError(null);
    setActionMessage(null);
    setReviewBusy(true);
    try {
      await api.submitForReview(lead.id);
      setActionMessage('Submitted for review. A reviewer will check the source next.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit for review.');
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
      setActionMessage(lead.isArchived ? 'Lead restored to active pipeline.' : 'Lead archived to vault.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Archive action failed.');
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
      setActionMessage('Structured research note added.');
      await fetchDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add research note.');
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center font-mono text-xs uppercase tracking-widest text-[#5C4E3E]">
        OPENING TVA CASE DOSSIER...
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 p-6 font-mono text-xs text-[#823628]">
        {error || 'Lead not found.'}
      </div>
    );
  }

  const stageIndex = Math.max(
    LEAD_STATUS_OPTIONS.findIndex((s) => s.value === lead.status),
    0
  );

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/leads"
          className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-[#5C4E3E] hover:text-[#8C541A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Lead Directory
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="bureau-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-semibold uppercase"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#8C541A]" />
              [ Edit Dossier ]
            </button>
          )}
          {canArchive && (
            <button
              type="button"
              onClick={handleArchiveToggle}
              className="bureau-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-semibold uppercase"
            >
              {lead.isArchived ? (
                <>
                  <ArchiveRestore className="h-3.5 w-3.5 text-[#5B6D49]" />
                  [ Restore ]
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5 text-[#8C541A]" />
                  [ Archive ]
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-4 py-3 font-mono text-xs text-[#823628]">
          {error}
        </div>
      )}
      {actionMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#5B6D49] bg-[#5B6D49]/12 px-4 py-3 font-mono text-xs text-[#3F4D32]"
        >
          <span>{actionMessage}</span>
          {canReview && nextLeadId && (
            <button
              type="button"
              onClick={() => {
                setActionMessage(null);
                setNextLeadId(null);
                navigate(`/leads/${nextLeadId}`);
              }}
              className="bureau-btn-primary px-3 py-1.5 text-[11px] font-bold uppercase"
            >
              [ Next Dossier In Queue ]
            </button>
          )}
        </div>
      )}

      {lead.verificationStatus === 'NEEDS_CORRECTION' && (() => {
        const flag = lead.activityLogs?.find((l) => l.action === 'FLAGGED_CORRECTION');
        const reason = flag?.details && typeof flag.details.comment === 'string' ? flag.details.comment : null;
        return (
          <section role="alert" className="flex flex-wrap items-start gap-3 rounded-lg border-2 border-[#A64B3A] bg-[#A64B3A]/10 px-4 py-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A64B3A]" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#823628]">
                CORRECTION REQUIRED{flag ? ` // FLAGGED BY ${flag.actor.name.toUpperCase()}` : ''}
              </p>
              <p className="mt-1 text-sm text-[#1B1714]">{reason ?? 'No reason was recorded.'}</p>
              <p className="mt-1 font-mono text-[10px] text-[#5C4E3E]">Fix the details, then submit the dossier for review again.</p>
            </div>
            {canSubmit && (
              <button type="button" onClick={handleSubmitForReview} disabled={reviewBusy} className="bureau-btn-primary px-3 py-2 font-mono text-[11px] font-bold uppercase disabled:opacity-50">
                [ Submit For Review ]
              </button>
            )}
          </section>
        );
      })()}

      {/* Loki TVA Manila File Folder Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Manila Case Dossier Folder */}
        <div className="animate-tva-fade-up flex flex-col lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-t-xl border border-b-0 border-[#C7B79A] bg-[#E3D5BC] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#1B1714]">
              <FileText className="h-3.5 w-3.5 text-[#8C541A]" />
              CASE DOSSIER: {lead.businessName}
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#7A6A55]">
                REF: TVA-{lead.id.slice(0, 8).toUpperCase()}
              </span>
              {lead.isSampleData && <SampleDataBadge />}
              {lead.isArchived && <ArchivedBadge />}
            </div>
          </div>

          <div className="bureau-panel space-y-5 rounded-tl-none p-6">
            {/* Folder Reference Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4C5AA] pb-3 font-mono text-[11px]">
              <span className="text-[#5C4E3E]">
                SOURCE: <strong className="text-[#1B1714]">{lead.sourceName}</strong>
              </span>
              <div className="flex items-center gap-2">
                <LeadStatusBadge status={lead.status} />
                <VerificationBadge status={lead.verificationStatus} />
              </div>
            </div>

            {/* 7-Stage Pipeline Progress Strip */}
            <div className="rounded-lg border border-[#D4C5AA] bg-[#EFE6D5]/60 px-3.5 py-2.5">
              <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-[#5C4E3E]">
                <span>SACRED TIMELINE PROGRESSION</span>
                <span>
                  STAGE {stageIndex + 1} / {LEAD_STATUS_OPTIONS.length}
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-7 gap-1.5">
                {LEAD_STATUS_OPTIONS.map((opt, idx) => (
                  <div
                    key={opt.value}
                    title={opt.label}
                    className={`h-1.5 rounded-full transition-all ${
                      idx <= stageIndex ? 'bg-[#B8732A]' : 'bg-[#D4C5AA]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Entity & Source URL Card */}
            <div className="rounded-xl border border-[#D4C5AA] bg-[#EFE6D5]/75 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5C4E3E]">
                    ENTITY &amp; SECTOR
                  </p>
                  <h1 className="mt-0.5 font-display text-2xl font-bold text-[#1B1714]">
                    {lead.businessName}
                  </h1>
                  <p className="mt-0.5 font-mono text-xs text-[#4A4338]">
                    {lead.industry} // {lead.location}
                  </p>
                </div>

                {lead.websiteUrl && (
                  <a
                    href={lead.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7B79A] bg-[#FBF5E9] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#8C541A] hover:border-[#8C541A]"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    WEBSITE
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#1B1714]">
                {lead.description || 'No business description recorded yet.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-[#D4C5AA] pt-3">
                {lead.serviceNeeds.map((sn) => (
                  <span
                    key={sn.id}
                    className="rounded border border-[#C7B79A] bg-[#FBF5E9] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#1B1714]"
                  >
                    {sn.serviceCategory.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Public Business Channels 2x2 Grid */}
            <div>
              <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C4E3E]">
                PUBLIC BUSINESS CHANNELS &amp; REGISTRY VERIFICATION (NON-PII)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2.5 rounded-lg border border-[#D4C5AA] bg-[#FBF5E9] p-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8C541A]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase text-[#5C4E3E]">
                        Public Contact Email
                      </p>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          lead.publicContactEmail ? 'bg-[#5B6D49]' : 'bg-[#C7B79A]'
                        }`}
                      />
                    </div>
                    <p className="truncate font-mono text-xs font-semibold text-[#1B1714]">
                      {lead.publicContactEmail || 'Not listed'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-[#D4C5AA] bg-[#FBF5E9] p-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#5B6D49]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase text-[#5C4E3E]">
                        Public Business Phone
                      </p>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          lead.publicPhone ? 'bg-[#5B6D49]' : 'bg-[#C7B79A]'
                        }`}
                      />
                    </div>
                    <p className="truncate font-mono text-xs font-semibold text-[#1B1714]">
                      {lead.publicPhone || 'Not listed'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-[#D4C5AA] bg-[#FBF5E9] p-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B8732A]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase text-[#5C4E3E]">
                        Official Contact Page
                      </p>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          lead.contactPageUrl ? 'bg-[#5B6D49]' : 'bg-[#C7B79A]'
                        }`}
                      />
                    </div>
                    {lead.contactPageUrl ? (
                      <a
                        href={lead.contactPageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate font-mono text-xs font-semibold text-[#8C541A] hover:underline"
                      >
                        {lead.contactPageUrl}
                      </a>
                    ) : (
                      <p className="font-mono text-xs text-[#7A7162]">Not listed</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-[#D4C5AA] bg-[#FBF5E9] p-3">
                  <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6B5876]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase text-[#5C4E3E]">
                        Public Social Channel
                      </p>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          lead.publicSocialUrl ? 'bg-[#5B6D49]' : 'bg-[#C7B79A]'
                        }`}
                      />
                    </div>
                    {lead.publicSocialUrl ? (
                      <a
                        href={lead.publicSocialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate font-mono text-xs font-semibold text-[#8C541A] hover:underline"
                      >
                        {lead.publicSocialUrl}
                      </a>
                    ) : (
                      <p className="font-mono text-xs text-[#7A7162]">Not listed</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Research Notes & Timeline Analysis */}
            <div className="border-t border-[#D4C5AA] pt-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#8C541A]">
                  RESEARCH NOTES &amp; TIMELINE ANALYSIS ({lead.researchNotes?.length ?? 0})
                </p>
                <span
                  className={`animate-tva-stamp rounded border-2 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${
                    lead.verificationStatus === 'VERIFIED'
                      ? 'border-[#5B6D49] bg-[#5B6D49]/10 text-[#3F4D32]'
                      : 'border-[#B8732A] bg-[#B8732A]/10 text-[#8C541A]'
                  }`}
                >
                  {lead.verificationStatus === 'VERIFIED'
                    ? 'VERIFIED FOR TIMELINE'
                    : 'AWAITING CLEARANCE'}
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {lead.researchNotes && lead.researchNotes.length > 0 ? (
                  lead.researchNotes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-lg border border-[#C7B79A] bg-[#FFFDF8] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-[#E2DBD0] pb-2 font-mono text-[11px] text-[#5C4E3E]">
                        <span className="font-semibold text-[#1B1714]">
                          {note.author.name} ({note.author.role})
                        </span>
                        <span>{new Date(note.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded border-l-4 border-[#5B6D49] bg-[#5B6D49]/8 p-2.5">
                          <p className="font-mono text-[10px] font-semibold uppercase text-[#3F4D32]">
                            PART I: SUITABILITY REASON
                          </p>
                          <p className="mt-1 text-[#1B1714]">{note.suitabilityReason}</p>
                        </div>
                        <div className="rounded border-l-4 border-[#B8732A] bg-[#B8732A]/10 p-2.5">
                          <p className="font-mono text-[10px] font-semibold uppercase text-[#8C541A]">
                            PART II: VERIFICATION NEEDED
                          </p>
                          <p className="mt-1 text-[#1B1714]">{note.verificationNeeded}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="font-mono text-xs text-[#5C4E3E]">No research notes added yet.</p>
                )}
              </div>

              {/* Add Research Note Form */}
              <form onSubmit={handleAddNote} className="bureau-panel-steel mt-4 space-y-3 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[11px] font-semibold uppercase text-[#3F4D32]">
                      Why Suitable for BASIXERA TECH *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={suitabilityReason}
                      onChange={(e) => setSuitabilityReason(e.target.value)}
                      placeholder="Specific web, UI/UX, software, or AI opportunity..."
                      className="bureau-input mt-1 w-full p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-semibold uppercase text-[#8C541A]">
                      What Needs Verification *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={verificationNeeded}
                      onChange={(e) => setVerificationNeeded(e.target.value)}
                      placeholder="Open questions or details a Reviewer should verify..."
                      className="bureau-input mt-1 w-full p-2.5 text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingNote}
                    className="bureau-btn-primary inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    {savingNote ? 'Saving...' : '[ Add Research Note ]'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Folder Controls & Provenance */}
        <div className="animate-tva-fade-up space-y-5 lg:col-span-4">
          <section className="bureau-panel p-5">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C541A]">
              7-Stage Pipeline Status
            </h2>
            <select
              value={lead.status}
              onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
              className="bureau-input mt-3 w-full px-3 py-2 text-sm font-semibold"
            >
              {LEAD_STATUS_OPTIONS.map((opt) => {
                const disabledForResearcher =
                  user?.role === 'RESEARCHER' &&
                  opt.value !== 'NEW' &&
                  opt.value !== 'RESEARCHING';
                return (
                  <option key={opt.value} value={opt.value} disabled={disabledForResearcher}>
                    {opt.label}
                    {disabledForResearcher ? ' (Reviewer+)' : ''}
                  </option>
                );
              })}
            </select>
            {user?.role === 'RESEARCHER' && (
              <p className="mt-2 font-mono text-[10px] text-[#5C4E3E]">
                Researchers update New &amp; Researching. Reviewers manage Reviewed through Converted.
              </p>
            )}
          </section>

          <section className="bureau-panel p-5">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B6D49]">
              Verification Audit Stamp
            </h2>
            <div className="mt-3 flex items-center gap-2">
              <VerificationBadge status={lead.verificationStatus} />
            </div>
            {lead.verifiedBy && (
              <p className="mt-2 font-mono text-[11px] text-[#5C4E3E]">
                Verified by <strong className="text-[#1B1714]">{lead.verifiedBy.name}</strong> on{' '}
                {lead.verifiedAt ? new Date(lead.verifiedAt).toLocaleDateString() : ''}
              </p>
            )}

            {canReview ? (
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleVerify('VERIFIED')}
                  disabled={reviewBusy || lead.verificationStatus === 'VERIFIED'}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3F4D32] bg-[#5B6D49] px-3 py-2 font-mono text-xs font-bold uppercase text-[#FBF5E9] transition hover:bg-[#4C5C3D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  [ Commit Verified ]
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerify('PENDING_REVIEW')}
                    disabled={reviewBusy || lead.verificationStatus === 'PENDING_REVIEW'}
                    className="rounded-lg border border-[#B8732A] bg-[#B8732A]/12 px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#8C541A] hover:bg-[#B8732A]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    [ Re-Audit ]
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlagOpen((v) => !v)}
                    disabled={reviewBusy || lead.verificationStatus === 'NEEDS_CORRECTION'}
                    aria-expanded={flagOpen}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#823628] hover:bg-[#A64B3A]/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    [ Flag ]
                  </button>
                </div>
                {flagOpen && (
                  <form
                    className="space-y-2 rounded-lg border border-[#A64B3A]/50 bg-[#A64B3A]/8 p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleVerify('NEEDS_CORRECTION', flagReason.trim());
                    }}
                  >
                    <label htmlFor="flag-reason" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#823628]">
                      What needs correcting? *
                    </label>
                    <textarea
                      id="flag-reason"
                      required
                      minLength={5}
                      rows={3}
                      autoFocus
                      value={flagReason}
                      onChange={(e) => setFlagReason(e.target.value)}
                      placeholder="e.g. Source link is a dead page; phone number does not match the website"
                      className="bureau-input w-full p-2.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => { setFlagOpen(false); setFlagReason(''); }} className="bureau-btn-secondary px-3 py-1.5 font-mono text-[11px] font-semibold uppercase">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={reviewBusy || flagReason.trim().length < 5}
                        className="rounded-lg border border-[#823628] bg-[#A64B3A] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#FBF5E9] hover:bg-[#8E3E2F] disabled:opacity-50"
                      >
                        [ File Flag ]
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="font-mono text-[10px] text-[#5C4E3E]">
                  {lead.verificationStatus === 'PENDING_REVIEW'
                    ? 'Awaiting a Reviewer to check the source.'
                    : 'Only Reviewer or Admin roles can mark leads Verified.'}
                </p>
                {canSubmit && lead.verificationStatus === 'UNVERIFIED' && (
                  <button
                    type="button"
                    onClick={handleSubmitForReview}
                    disabled={reviewBusy}
                    className="bureau-btn-primary w-full px-3 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
                  >
                    [ Submit For Review ]
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="bureau-panel p-5 text-xs">
            <h2 className="border-b border-[#D4C5AA] pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8C541A]">
              Source Provenance
            </h2>
            <dl className="mt-3 space-y-2.5">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#7A7162]">Source Type</dt>
                <dd className="font-mono font-semibold text-[#1B1714]">{lead.sourceType}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#7A7162]">Source Name</dt>
                <dd className="font-semibold text-[#1B1714]">{lead.sourceName}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#7A7162]">Source URL</dt>
                <dd>
                  <a
                    href={lead.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 break-all font-mono text-[11px] text-[#8C541A] hover:underline"
                  >
                    {lead.sourceUrl}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#7A7162]">Research Date</dt>
                <dd className="font-mono font-medium text-[#1B1714]">
                  {lead.researchDate.slice(0, 10)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#7A7162]">Created By</dt>
                <dd className="font-medium text-[#1B1714]">
                  {lead.createdBy.name} ({lead.createdBy.role})
                </dd>
              </div>
            </dl>
          </section>

          <section className="bureau-panel p-5">
            <h2 className="border-b border-[#D4C5AA] pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B5876]">
              Chronology Log
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs">
              {lead.activityLogs?.map((log) => (
                <li key={log.id} className="border-l-2 border-[#B8732A] pl-3">
                  <p className="font-mono text-[11px] font-semibold text-[#1B1714]">
                    {log.action === 'UPDATED' && typeof log.details?.summary === 'string'
                      ? String(log.details.summary).toUpperCase()
                      : log.action.replace(/_/g, ' ')}
                  </p>
                  {log.action === 'FLAGGED_CORRECTION' && typeof log.details?.comment === 'string' && (
                    <p className="text-xs text-[#823628]">“{log.details.comment}”</p>
                  )}
                  <p className="font-mono text-[10px] text-[#5C4E3E]">
                    {log.actor.name} / {new Date(log.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <LeadFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={() => fetchDetail()}
        categories={categories}
        initialLead={lead}
      />
    </div>
  );
}
