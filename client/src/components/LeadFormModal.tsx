import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { ApiError, api } from '../services/api';
import {
  DuplicateMatch,
  Lead,
  ServiceCategory,
  SOURCE_TYPE_OPTIONS,
  SourceType,
} from '../types';
import { Dialog, FieldGroup } from './Dialog';
import { DuplicateWarningBanner } from './DuplicateWarningBanner';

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

  // Live duplicate check while the name or website is typed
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
      setError('This looks like a lead you already have. Check the matches above, then tick the box to save it anyway.');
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
        setError('A matching lead already exists. Check the matches above, then tick the box to save it anyway.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not save the lead. Try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const field = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    opts: { required?: boolean; type?: string; placeholder?: string } = {}
  ) => (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {opts.required && <span className="text-bad"> *</span>}
      </label>
      <input
        id={id}
        required={opts.required}
        type={opts.type ?? 'text'}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={opts.placeholder}
        className="input"
      />
    </div>
  );

  return (
    <Dialog
      title={isEdit ? 'Edit lead' : 'Add lead'}
      description={isEdit ? initialLead!.businessName : 'Record a business you found and where you found it'}
      onClose={onClose}
      width="max-w-3xl"
      dirty={dirty && !submitting}
      discardLabel={isEdit ? 'Discard your changes?' : 'Discard this lead?'}
      footer={(requestClose) => (
        <>
          <button type="button" onClick={requestClose} className="btn-secondary">Cancel</button>
          <button type="submit" form="lead-form" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add lead'}
          </button>
        </>
      )}
    >
      <form id="lead-form" onSubmit={handleSubmit} onChange={() => setDirty(true)}>
        {(duplicates.length > 0 || error) && (
          <div className="space-y-3 px-6 pt-5">
            <DuplicateWarningBanner matches={duplicates} confirmDuplicate={confirmDuplicate} onConfirmChange={setConfirmDuplicate} />
            {error && <div role="alert" className="rounded-lg border border-bad/30 bg-bad-soft px-3 py-3 text-[13px] text-bad">{error}</div>}
          </div>
        )}

        <FieldGroup title="Business">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('bn', 'Business name', businessName, setBusinessName, { required: true, placeholder: 'e.g. Veridian Logistics Ltd.' })}
            {field('wu', 'Website', websiteUrl, setWebsiteUrl, { type: 'url', placeholder: 'https://company.com' })}
            {field('in', 'Industry', industry, setIndustry, { required: true, placeholder: 'e.g. Healthcare' })}
            {field('lo', 'Location', location, setLocation, { required: true, placeholder: 'e.g. Chennai, India' })}
          </div>
          <div className="mt-4">
            <label htmlFor="de" className="field-label">Description</label>
            <textarea id="de" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What the business does and what you noticed about its online presence" className="input" />
          </div>
        </FieldGroup>

        <FieldGroup title="Where you found it" hint="Required, so anyone can re-check the lead later">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="st" className="field-label">Source type</label>
              <select id="st" value={sourceType} onChange={(e) => setSourceType(e.target.value as SourceType)} className="input">
                {SOURCE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            {field('rd', 'Research date', researchDate, setResearchDate, { required: true, type: 'date' })}
            {field('sn', 'Source name', sourceName, setSourceName, { required: true, placeholder: 'e.g. Chennai Business Directory' })}
            {field('su', 'Source link', sourceUrl, setSourceUrl, { required: true, type: 'url', placeholder: 'https://directory.org/listing' })}
          </div>
        </FieldGroup>

        <FieldGroup title="Public contact channels" hint="Only details the business lists publicly, like info@ addresses or a contact page. No personal contacts.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field('pe', 'Public email', publicContactEmail, setPublicContactEmail, { type: 'email', placeholder: 'info@company.com' })}
            {field('pp', 'Business phone', publicPhone, setPublicPhone, { placeholder: '+91 44 2800 1100' })}
            {field('cp', 'Contact page', contactPageUrl, setContactPageUrl, { type: 'url', placeholder: 'https://company.com/contact' })}
            {field('ps', 'Company social profile', publicSocialUrl, setPublicSocialUrl, { type: 'url', placeholder: 'https://linkedin.com/company/…' })}
          </div>
        </FieldGroup>

        <FieldGroup title="Possible service needs" hint="Pick every service BASIXERA TECH could offer them">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCategory(cat.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
                    active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line-strong bg-white text-fg-muted hover:border-fg-faint hover:text-fg'
                  }`}
                >
                  {active && <Check className="h-4 w-4" aria-hidden />}
                  {cat.name}
                </button>
              );
            })}
          </div>
        </FieldGroup>

        {!isEdit && (
          <FieldGroup title="First research note" hint="Optional. Fill both boxes to save a note with the lead.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sr" className="field-label">Why it's a good prospect</label>
                <textarea id="sr" rows={2} value={suitabilityReason} onChange={(e) => setSuitabilityReason(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor="vn" className="field-label">Still to verify</label>
                <textarea id="vn" rows={2} value={verificationNeeded} onChange={(e) => setVerificationNeeded(e.target.value)} className="input" />
              </div>
            </div>
          </FieldGroup>
        )}
      </form>
    </Dialog>
  );
}
