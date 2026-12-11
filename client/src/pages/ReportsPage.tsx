import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ArchivedBadge, LeadStatusBadge, SampleDataBadge, SourceCite, VerificationBadge } from '../components/Badges';
import { PageHeader } from '../components/Layout';
import { api } from '../services/api';
import { LEAD_STATUS_OPTIONS, ReportPreviewResponse } from '../types';

const CARRIED_LABELS: Record<string, string> = {
  q: 'Search',
  industry: 'Industry',
  location: 'Location',
  serviceCategoryId: 'Service',
  verificationStatus: 'Verification',
  fromDate: 'From',
  toDate: 'To',
};

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialIdsParam = searchParams.get('ids');

  // Filters handed over from the Leads page ("Export these"). Stage and archive
  // scope get their own controls here; the rest are shown as a removable summary.
  const carried = useMemo(() => {
    const out: Record<string, string> = {};
    Object.keys(CARRIED_LABELS).forEach((k) => {
      const v = searchParams.get(k);
      if (v) out[k] = v;
    });
    return out;
  }, [searchParams]);
  const carriedCount = Object.keys(carried).length;
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [droppedNotice, setDroppedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!carried.serviceCategoryId) return;
    api
      .getCategories()
      .then((r) => setCategoryNames(Object.fromEntries(r.categories.map((c) => [c.id, c.name]))))
      .catch(() => {});
  }, [carried.serviceCategoryId]);

  const [preview, setPreview] = useState<ReportPreviewResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIdsParam ? initialIdsParam.split(',').filter(Boolean) : []);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? '');
  const [archivedFilter, setArchivedFilter] = useState<'active' | 'archived' | 'all'>(
    (['active', 'archived', 'all'] as const).find((v) => v === searchParams.get('archived')) ?? 'active'
  );
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.previewReport({
        filters: { ...carried, status: statusFilter || undefined, archived: archivedFilter },
      });
      setPreview(res);
      // Never export something the person can't see: unselect leads outside this
      // filter, and say so instead of doing it silently.
      const validSet = new Set(res.leads.map((l) => l.id));
      setSelectedIds((prev) => {
        const kept = prev.filter((id) => validSet.has(id));
        const dropped = prev.length - kept.length;
        setDroppedNotice(
          dropped > 0
            ? `${dropped} selected ${dropped === 1 ? 'lead is' : 'leads are'} outside these filters, so ${dropped === 1 ? 'it was' : 'they were'} unselected.`
            : null
        );
        return kept;
      });
    } catch (err) {
      setError(err instanceof Error ? `${err.message} Reload the page to try again.` : 'Could not load leads for the report. Reload the page to try again.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, archivedFilter, carried]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const selectAll = () => {
    if (!preview) return;
    if (selectedIds.length === preview.leads.length) setSelectedIds([]);
    else setSelectedIds(preview.leads.map((l) => l.id));
  };

  const effectivePayload =
    selectedIds.length > 0
      ? { leadIds: selectedIds }
      : { filters: { ...carried, status: statusFilter || undefined, archived: archivedFilter } };

  const handleExport = async (format: 'csv' | 'pdf') => {
    setExporting(format);
    setError(null);
    try {
      await api.downloadReport(format, effectivePayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not create the ${format.toUpperCase()}. Try again.`);
    } finally {
      setExporting(null);
    }
  };

  const selectedLeads = preview && selectedIds.length > 0 ? preview.leads.filter((l) => selectedIds.includes(l.id)) : preview?.leads ?? [];
  const verifiedCount = selectedLeads.filter((l) => l.verificationStatus === 'VERIFIED').length;
  const matching = preview?.leads.length ?? 0;

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Choose leads by filter or tick them one by one, then download a CSV or PDF built from the live records"
        actions={
          <>
            <button type="button" disabled={exporting !== null || selectedLeads.length === 0} onClick={() => handleExport('csv')} className="btn-secondary">
              <FileSpreadsheet className="h-4 w-4" />
              {exporting === 'csv' ? 'Preparing CSV…' : 'Download CSV'}
            </button>
            <button type="button" disabled={exporting !== null || selectedLeads.length === 0} onClick={() => handleExport('pdf')} className="btn-primary">
              <FileText className="h-4 w-4" />
              {exporting === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
            </button>
          </>
        }
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="w-full sm:w-56">
            <label htmlFor="rs" className="field-label">Stage</label>
            <select id="rs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input">
              <option value="">Any stage</option>
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-56">
            <label htmlFor="ra" className="field-label">Include</label>
            <select id="ra" value={archivedFilter} onChange={(e) => setArchivedFilter(e.target.value as 'active' | 'archived' | 'all')} className="input">
              <option value="active">Active leads</option>
              <option value="archived">Archived leads</option>
              <option value="all">All leads</option>
            </select>
          </div>
          <div className="ml-auto text-right text-[13px]">
            <p className="font-medium">
              {selectedIds.length > 0
                ? `${selectedIds.length} selected for export`
                : matching === 1
                ? 'The 1 matching lead will be exported'
                : `All ${matching} matching leads will be exported`}
            </p>
            <p className="text-fg-muted">{verifiedCount} of them verified</p>
          </div>
        </div>

        {carriedCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 text-[13px]">
            <span className="text-fg-muted">Also filtered by</span>
            {Object.entries(carried).map(([k, v]) => (
              <span key={k} className="rounded-md bg-paper px-2 py-1 text-fg">
                {CARRIED_LABELS[k]}:{' '}
                {k === 'serviceCategoryId' ? categoryNames[v] ?? '…' : k === 'verificationStatus' ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ') : v}
              </span>
            ))}
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams();
                if (statusFilter) next.set('status', statusFilter);
                if (archivedFilter !== 'active') next.set('archived', archivedFilter);
                setSearchParams(next);
              }}
              className="btn-ghost py-1"
            >
              <X className="h-4 w-4" />
              Remove
            </button>
          </div>
        )}

        {droppedNotice && (
          <div role="status" className="flex items-center justify-between gap-3 border-b border-warn/20 bg-warn-soft px-4 py-3 text-[13px] text-fg">
            {droppedNotice}
            <button type="button" onClick={() => setDroppedNotice(null)} className="text-fg-muted hover:text-fg" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && <div role="alert" className="border-b border-bad/20 bg-bad-soft px-4 py-3 text-[13px] text-bad">{error}</div>}

        <div className="overflow-x-auto">
          <table className="table min-w-[760px]">
            <thead>
              <tr>
                <th className="w-10">
                  <input
                    type="checkbox"
                    checked={Boolean(preview?.leads.length) && selectedIds.length === preview?.leads.length}
                    onChange={selectAll}
                    aria-label="Select every lead"
                    className="h-4 w-4 accent-brand"
                  />
                </th>
                <th>Business</th>
                <th>Service needs</th>
                <th>Stage</th>
                <th>Verification</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}><td colSpan={6}><div className="h-8 animate-pulse rounded bg-paper" /></td></tr>
                ))
              ) : preview && preview.leads.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-fg-muted">No leads match these filters. Change the stage or include archived leads.</td></tr>
              ) : (
                preview?.leads.map((lead) => (
                  <tr key={lead.id} className={selectedIds.includes(lead.id) ? 'bg-brand-soft/50' : ''}>
                    <td>
                      <input type="checkbox" checked={selectedIds.includes(lead.id)} onChange={() => toggleId(lead.id)} aria-label={`Include ${lead.businessName}`} className="h-4 w-4 accent-brand" />
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{lead.businessName}</span>
                        {lead.isArchived && <ArchivedBadge />}
                      </div>
                      <p className="text-[12px] text-fg-muted">
                        {lead.industry} · {lead.location}
                        {lead.isSampleData && <> · <SampleDataBadge /></>}
                      </p>
                    </td>
                    <td className="text-fg-muted">{lead.serviceNeeds.map((sn) => sn.serviceCategory.name).join(', ') || 'None'}</td>
                    <td><LeadStatusBadge status={lead.status} /></td>
                    <td><VerificationBadge status={lead.verificationStatus} /></td>
                    <td className="max-w-[240px]"><SourceCite stacked name={lead.sourceName} url={lead.sourceUrl} date={lead.researchDate} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
