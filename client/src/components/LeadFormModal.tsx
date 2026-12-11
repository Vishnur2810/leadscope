import React, { useEffect, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { ApiError, api } from '../services/api';
import {
  DuplicateMatch,
  Lead,
  ServiceCategory,
  SOURCE_TYPE_OPTIONS,
  SourceType,
} from '../types';
import { DuplicateWarningBanner } from './DuplicateWarningBanner';
import { DiscardBar, useDiscardGuard } from './DiscardGuard';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (lead: Lead) => void;
  categories: ServiceCategory[];
  initialLead?: Lead | null;
}

export function LeadFormModal({ open, onClose, onSaved, categories, initialLead }: Props) {
  const isEdit = Boolean(initialLead);

  const [businessName, setBusinessName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [publicContactEmail, setPublicContactEmail] = useState('');
  const [publicPhone, setPublicPhone] = useState('');
  const [contactPageUrl, setContactPageUrl] = useState('');
  const [publicSocialUrl, setPublicSocialUrl] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('MANUAL_RESEARCH');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [researchDate, setResearchDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [suitabilityReason, setSuitabilityReason] = useState('');
  const [verificationNeeded, setVerificationNeeded] = useState('');

  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const guard = useDiscardGuard(open, dirty && !submitting, onClose);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDuplicates([]);
    setConfirmDuplicate(false);
    setDirty(false);

    if (initialLead) {
      setBusinessName(initialLead.businessName);
      setWebsiteUrl(initialLead.websiteUrl ?? '');
      setIndustry(initialLead.industry);
      setLocation(initialLead.location);
      setDescription(initialLead.description);
      setPublicContactEmail(initialLead.publicContactEmail ?? '');
      setPublicPhone(initialLead.publicPhone ?? '');
      setContactPageUrl(initialLead.contactPageUrl ?? '');
      setPublicSocialUrl(initialLead.publicSocialUrl ?? '');
      setSourceType(initialLead.sourceType);
      setSourceName(initialLead.sourceName);
      setSourceUrl(initialLead.sourceUrl);
      setResearchDate(initialLead.researchDate.slice(0, 10));
      setSelectedCategoryIds(initialLead.serviceNeeds.map((sn) => sn.serviceCategoryId));
      setSuitabilityReason('');
      setVerificationNeeded('');
    } else {
      setBusinessName('');
      setWebsiteUrl('');
      setIndustry('');
      setLocation('');
      setDescription('');
      setPublicContactEmail('');
      setPublicPhone('');
      setContactPageUrl('');
      setPublicSocialUrl('');
      setSourceType('MANUAL_RESEARCH');
      setSourceName('');
      setSourceUrl('');
      setResearchDate(new Date().toISOString().slice(0, 10));
      setSelectedCategoryIds([]);
      setSuitabilityReason('');
      setVerificationNeeded('');
    }
  }, [open, initialLead]);

  useEffect(() => {
    if (!open) return;
    const trimmedName = businessName.trim();
    const trimmedUrl = websiteUrl.trim();
    if (trimmedName.length < 3 && trimmedUrl.length < 5) {
      setDuplicates([]);
      return;
    }

    const timer = setTimeout(() => {
      api
        .checkDuplicates({
          businessName: trimmedName || trimmedUrl,
          websiteUrl: trimmedUrl || null,
          excludeId: initialLead?.id,
        })
        .then((res) => setDuplicates(res.matches))
        .catch(() => {});
    }, 400);

    return () => clearTimeout(timer);
  }, [open, businessName, websiteUrl, initialLead?.id]);

  if (!open) return null;

  const toggleCategory = (id: string) => {
    setDirty(true);
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (duplicates.length > 0 && !confirmDuplicate) {
      setError('Review the variance alert above and confirm override to proceed.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        businessName,
        websiteUrl: websiteUrl || null,
        industry,
        location,
        description,
        publicContactEmail: publicContactEmail || null,
        publicPhone: publicPhone || null,
        contactPageUrl: contactPageUrl || null,
        publicSocialUrl: publicSocialUrl || null,
        sourceType,
        sourceName,
        sourceUrl,
        researchDate,
        serviceCategoryIds: selectedCategoryIds,
        confirmDuplicate,
        ...(!isEdit && suitabilityReason && verificationNeeded
          ? { suitabilityReason, verificationNeeded }
          : {}),
      };

      const res = isEdit
        ? await api.updateLead(initialLead!.id, payload)
        : await api.createLead(payload);

      onSaved(res.lead);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.code === 'DUPLICATE_DETECTED') {
        const data = err.payload as { matches?: DuplicateMatch[] };
        if (data.matches) setDuplicates(data.matches);
        setError('Duplicate lead detected. Confirm override above if intentional.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save lead.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1714]/70 p-4 backdrop-blur-sm">
      <div className="bureau-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#3A3129] bg-[#1B1714] px-6 py-4 text-[#FAF6EE]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D89B56]">
              DOSSIER INGESTION
            </p>
            <h2 className="font-display text-lg font-bold">
              {isEdit ? 'Edit Lead Dossier' : 'Register New Business Lead'}
            </h2>
          </div>
          <button
            type="button"
            onClick={guard.requestClose}
            aria-label="Close"
            className="rounded-lg border border-[#4A3F35] p-1.5 text-[#D7CFC0] hover:border-[#B8732A] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} onChange={() => setDirty(true)} className="space-y-5 p-6">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#2E5A88]/40 bg-[#2E5A88]/10 px-3.5 py-2.5 text-xs text-[#23476C]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#2E5A88]" />
            <span>
              <strong>Privacy Boundary:</strong> Store only publicly listed business channels (e.g.,{' '}
              <code>info@</code>, official contact page, public company line). Zero private PII.
            </span>
          </div>

          <DuplicateWarningBanner
            matches={duplicates}
            confirmDuplicate={confirmDuplicate}
            onConfirmChange={setConfirmDuplicate}
          />

          {error && (
            <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-4 py-2.5 font-mono text-xs text-[#823628]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[#4A4338]">
                Business Name *
              </label>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Veridian Logistics Group Ltd."
                className="bureau-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[#4A4338]">
                Website URL
              </label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://company.com"
                className="bureau-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[#4A4338]">
                Industry *
              </label>
              <input
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Healthcare & Diagnostics"
                className="bureau-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-semibold uppercase text-[#4A4338]">
                Location *
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Chennai, India"
                className="bureau-input mt-1 w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] font-semibold uppercase text-[#4A4338]">
              Operational Overview
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Publicly observed business operations, digital footprint, or gaps..."
              className="bureau-input mt-1 w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="border-t border-[#D7CFC0] pt-4">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2E5A88]">
              Public Business Contact Channels (Non-PII)
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Public Contact Email</label>
                <input
                  type="email"
                  value={publicContactEmail}
                  onChange={(e) => setPublicContactEmail(e.target.value)}
                  placeholder="info@company.com"
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Public Business Phone</label>
                <input
                  value={publicPhone}
                  onChange={(e) => setPublicPhone(e.target.value)}
                  placeholder="+91-44-2800-1100"
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Official Contact Page URL</label>
                <input
                  type="url"
                  value={contactPageUrl}
                  onChange={(e) => setContactPageUrl(e.target.value)}
                  placeholder="https://company.com/contact"
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Public Company Social URL</label>
                <input
                  type="url"
                  value={publicSocialUrl}
                  onChange={(e) => setPublicSocialUrl(e.target.value)}
                  placeholder="https://linkedin.com/company/..."
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#D7CFC0] pt-4">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8C541A]">
              Source Attribution (Required)
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Source Type *</label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as SourceType)}
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                >
                  {SOURCE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Research Date *</label>
                <input
                  required
                  type="date"
                  value={researchDate}
                  onChange={(e) => setResearchDate(e.target.value)}
                  className="bureau-input mt-1 w-full px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Source Name *</label>
                <input
                  required
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g. India Logistics Public Directory"
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A4338]">Source URL *</label>
                <input
                  required
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://directory.org/listing"
                  className="bureau-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#D7CFC0] pt-4">
            <p className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B7465]">
              BASIXERA TECH Service Needs
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                      active
                        ? 'border-[#2E5A88] bg-[#2E5A88] text-[#FAF6EE]'
                        : 'border-[#C2B8A0] bg-[#FAF6EE] text-[#4A4338] hover:border-[#2E5A88]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {!isEdit && (
            <div className="bureau-panel-steel grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#35564A]">
                  Initial Note: Suitability Reason
                </label>
                <textarea
                  rows={2}
                  value={suitabilityReason}
                  onChange={(e) => setSuitabilityReason(e.target.value)}
                  placeholder="Why is this business a good fit?"
                  className="bureau-input mt-1 w-full p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-semibold uppercase text-[#8C541A]">
                  Initial Note: Verification Needed
                </label>
                <textarea
                  rows={2}
                  value={verificationNeeded}
                  onChange={(e) => setVerificationNeeded(e.target.value)}
                  placeholder="What still needs verification?"
                  className="bureau-input mt-1 w-full p-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {guard.confirming && (
            <DiscardBar
              label={isEdit ? 'DISCARD YOUR CHANGES?' : 'DISCARD THIS LEAD?'}
              onKeep={guard.keepEditing}
              onDiscard={guard.discard}
            />
          )}

          <div className="flex justify-end gap-3 border-t border-[#D7CFC0] pt-4">
            <button
              type="button"
              onClick={guard.requestClose}
              className="bureau-btn-secondary px-4 py-2 font-mono text-xs font-semibold uppercase"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bureau-btn-primary px-5 py-2 font-mono text-xs font-semibold uppercase disabled:opacity-50"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save Update' : 'Log Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
