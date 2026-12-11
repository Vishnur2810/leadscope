import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderKanban,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArchivedBadge,
  LeadStatusBadge,
  SampleDataBadge,
  VerificationBadge,
} from '../components/Badges';
import { CsvImportModal } from '../components/CsvImportModal';
import { LeadFormModal } from '../components/LeadFormModal';
import { api } from '../services/api';
import {
  LEAD_STATUS_OPTIONS,
  Lead,
  ServiceCategory,
  VERIFICATION_STATUS_OPTIONS,
} from '../types';

export function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [industries, setIndustries] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const q = searchParams.get('q') ?? '';
  const industry = searchParams.get('industry') ?? '';
  const location = searchParams.get('location') ?? '';
  const serviceCategoryId = searchParams.get('serviceCategoryId') ?? '';
  const status = searchParams.get('status') ?? '';
  const verificationStatus = searchParams.get('verificationStatus') ?? '';
  const archived = searchParams.get('archived') ?? 'active';
  const pendingReview = searchParams.get('pendingReview') === 'true';
  const fromDate = searchParams.get('fromDate') ?? '';
  const toDate = searchParams.get('toDate') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [leadsRes, catRes] = await Promise.all([
        api.getLeads({
          q,
          industry,
          location,
          serviceCategoryId,
          status,
          verificationStatus: pendingReview ? '' : verificationStatus,
          archived,
          pendingReview,
          fromDate,
          toDate,
          page,
          limit: 15,
        }),
        api.getCategories(),
      ]);
      setLeads(leadsRes.items);
      setTotal(leadsRes.total);
      setTotalPages(leadsRes.totalPages);
      setIndustries(leadsRes.facets.industries);
      setLocations(leadsRes.facets.locations);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [
    q,
    industry,
    location,
    serviceCategoryId,
    status,
    verificationStatus,
    archived,
    pendingReview,
    fromDate,
    toDate,
    page,
  ]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Clear the selection when filters change, so an export never includes hidden rows
  const filterKey = [q, industry, location, serviceCategoryId, status, verificationStatus, archived, pendingReview, fromDate, toDate].join('|');
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current !== filterKey) {
      lastFilterKey.current = filterKey;
      setSelectedIds([]);
    }
  }, [filterKey]);

  // Search waits until typing pauses instead of querying on every keystroke
  const [searchInput, setSearchInput] = useState(q);
  const firstSearch = useRef(true);
  useEffect(() => {
    if (firstSearch.current) {
      firstSearch.current = false;
      return;
    }
    const t = setTimeout(() => {
      if (searchInput.trim() !== q) updateFilter('q', searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = leads.map((l) => l.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const goToReportsWithSelection = () => {
    const qs = selectedIds.length > 0 ? `?ids=${selectedIds.join(',')}` : '';
    navigate(`/reports${qs}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C9BFA8] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2E5A88]">
            <FolderKanban className="h-3.5 w-3.5" />
            02 // LEAD DOSSIER INDEX
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#1B1714]">
            Business Lead Directory
          </h1>
          <p className="mt-1 font-mono text-xs text-[#6B6254]">
            {total} RECORD{total === 1 ? '' : 'S'} MATCHED // SOURCE-ATTRIBUTED &amp; DUPLICATE-GUARDED
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={goToReportsWithSelection}
              className="inline-flex items-center gap-2 rounded-lg border border-[#B8732A] bg-[#B8732A]/15 px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#8C541A] transition hover:bg-[#B8732A]/25"
            >
              <FileText className="h-3.5 w-3.5" />
              Export Selected ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="bureau-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-semibold uppercase"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#4B7465]" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bureau-btn-primary inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold uppercase"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Multi-Facet Query Panel */}
      <div className="bureau-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D7CFC0] pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B1714]">
            <Filter className="h-3.5 w-3.5 text-[#2E5A88]" />
            Multi-Facet Query Controls
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter('pendingReview', pendingReview ? '' : 'true')}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase transition ${
                pendingReview
                  ? 'border-[#B8732A] bg-[#B8732A] text-[#FAF6EE]'
                  : 'border-[#B8732A]/50 bg-[#B8732A]/12 text-[#8C541A] hover:bg-[#B8732A]/20'
              }`}
            >
              Pending Audit Queue
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="bureau-btn-secondary inline-flex items-center gap-1 px-3 py-1 font-mono text-[11px] font-semibold uppercase"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#847A68]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, website, source..."
              className="bureau-input w-full py-2 pl-9 pr-3 font-mono text-xs"
            />
          </div>

          <select
            value={industry}
            onChange={(e) => updateFilter('industry', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs"
          >
            <option value="">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={location}
            onChange={(e) => updateFilter('location', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs"
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={serviceCategoryId}
            onChange={(e) => updateFilter('serviceCategoryId', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs"
          >
            <option value="">All Service Needs</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs"
          >
            <option value="">All 7 Pipeline Stages</option>
            {LEAD_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={pendingReview ? '' : verificationStatus}
            disabled={pendingReview}
            onChange={(e) => updateFilter('verificationStatus', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs disabled:opacity-45"
          >
            <option value="">All Verification States</option>
            {VERIFICATION_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={archived}
            onChange={(e) => updateFilter('archived', e.target.value)}
            className="bureau-input px-3 py-2 font-mono text-xs"
          >
            <option value="active">Active Leads Only</option>
            <option value="archived">Archived Vault Only</option>
            <option value="all">Active + Archived</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => updateFilter('fromDate', e.target.value)}
              aria-label="From research date"
              className="bureau-input w-1/2 px-2 py-2 font-mono text-xs"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => updateFilter('toDate', e.target.value)}
              aria-label="To research date"
              className="bureau-input w-1/2 px-2 py-2 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#A64B3A] bg-[#A64B3A]/12 px-4 py-3 font-mono text-xs text-[#823628]">
          {error}
        </div>
      )}

      {/* Dossier Table */}
      <div className="bureau-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#D7CFC0] text-left text-xs">
            <thead className="bg-[#1B1714] font-mono text-[10px] uppercase tracking-[0.15em] text-[#D89B56]">
              <tr>
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && leads.every((l) => selectedIds.includes(l.id))}
                    onChange={toggleSelectAllVisible}
                    aria-label="Select all visible leads"
                    className="h-4 w-4 accent-[#2E5A88]"
                  />
                </th>
                <th className="px-4 py-3.5">Business Entity</th>
                <th className="px-4 py-3.5">Service Needs</th>
                <th className="px-4 py-3.5">Pipeline Stage</th>
                <th className="px-4 py-3.5">Audit Stamp</th>
                <th className="px-4 py-3.5">Source &amp; Date</th>
                <th className="px-4 py-3.5 text-right">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DBD0] bg-[#FAF6EE]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center font-mono text-xs text-[#6B6254]">
                    LOADING LIVE LEADS FROM POSTGRESQL...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center font-mono text-xs text-[#6B6254]">
                    NO LEADS MATCH YOUR CURRENT FILTERS.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="transition hover:bg-[#EDE7DA]/70">
                    <td className="px-4 py-3.5 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => toggleSelect(lead.id)}
                        aria-label={`Select ${lead.businessName}`}
                        className="mt-0.5 h-4 w-4 accent-[#2E5A88]"
                      />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/leads/${lead.id}`}
                          className="font-display text-sm font-bold text-[#1B1714] hover:text-[#2E5A88] hover:underline"
                        >
                          {lead.businessName}
                        </Link>
                        {lead.isSampleData && <SampleDataBadge />}
                        {lead.isArchived && <ArchivedBadge />}
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6B6254]">
                        {lead.industry} / {lead.location}
                      </p>
                      {lead.websiteUrl && (
                        <a
                          href={lead.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#2E5A88] hover:underline"
                        >
                          {lead.normalizedDomain || lead.websiteUrl}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap gap-1">
                        {lead.serviceNeeds.map((sn) => (
                          <span
                            key={sn.id}
                            className="rounded border border-[#C9BFA8] bg-[#EDE7DA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1B1714]"
                          >
                            {sn.serviceCategory.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <LeadStatusBadge status={lead.status} />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <VerificationBadge status={lead.verificationStatus} />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#1B1714]">{lead.sourceName}</p>
                      <p className="font-mono text-[11px] text-[#6B6254]">
                        {lead.researchDate.slice(0, 10)} / {lead._count?.researchNotes ?? 0} {(lead._count?.researchNotes ?? 0) === 1 ? 'note' : 'notes'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <Link
                        to={`/leads/${lead.id}`}
                        className="bureau-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase"
                      >
                        {lead.isArchived && <Archive className="h-3 w-3" />}
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#D7CFC0] bg-[#EDE7DA] px-4 py-3 font-mono text-xs text-[#4A4338]">
            <span>
              PAGE {page} OF {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilter('page', String(page - 1))}
                className="bureau-btn-secondary px-3 py-1 font-semibold uppercase disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateFilter('page', String(page + 1))}
                className="bureau-btn-secondary px-3 py-1 font-semibold uppercase disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <LeadFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={() => fetchLeads()}
        categories={categories}
      />

      <CsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => fetchLeads()}
      />
    </div>
  );
}
