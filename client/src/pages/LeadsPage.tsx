import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, Plus, Search, SlidersHorizontal, Upload, X } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArchivedBadge, LeadStatusBadge, SampleDataBadge, SourceCite, VerificationBadge } from '../components/Badges';
import { CsvImportModal } from '../components/CsvImportModal';
import { LeadFormModal } from '../components/LeadFormModal';
import { PageHeader } from '../components/Layout';
import { api } from '../services/api';
import { LEAD_STATUS_OPTIONS, Lead, ServiceCategory, VERIFICATION_STATUS_OPTIONS } from '../types';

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
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  // Search waits until typing pauses, so each keystroke doesn't hit the API.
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

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  // A selection only makes sense for the list it was made in: clear it when filters change.
  const filterKey = [q, industry, location, serviceCategoryId, status, verificationStatus, archived, pendingReview, fromDate, toDate].join('|');
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current !== filterKey) {
      lastFilterKey.current = filterKey;
      setSelectedIds([]);
    }
  }, [filterKey]);

  /** The current filters as a query string the Reports page understands. */
  const reportQuery = () => {
    const qs = new URLSearchParams();
    const add = (k: string, v: string) => {
      if (v) qs.set(k, v);
    };
    add('q', q);
    add('industry', industry);
    add('location', location);
    add('serviceCategoryId', serviceCategoryId);
    add('status', status);
    add('verificationStatus', pendingReview ? '' : verificationStatus);
    if (archived !== 'active') qs.set('archived', archived);
    add('fromDate', fromDate);
    add('toDate', toDate);
    return qs.toString();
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
      setError(err instanceof Error ? `${err.message} Reload the page to try again.` : 'Could not load leads. Reload the page to try again.');
    } finally {
      setLoading(false);
    }
  }, [q, industry, location, serviceCategoryId, status, verificationStatus, archived, pendingReview, fromDate, toDate, page]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // "Add lead" links elsewhere in the app point to /leads?new=true
  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setAddOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const activeFilterCount =
    [industry, location, serviceCategoryId, status, verificationStatus, fromDate, toDate].filter(Boolean).length +
    (pendingReview ? 1 : 0) +
    (archived !== 'active' ? 1 : 0);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = leads.map((l) => l.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    else setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
  };

  const notesLabel = (lead: Lead) => {
    const n = lead._count?.researchNotes ?? 0;
    return `${n} ${n === 1 ? 'note' : 'notes'}`;
  };
  const rq = reportQuery();
  const exportHref = `/reports${rq ? `?${rq}` : ''}`;

  return (
    <div>
      <PageHeader
        title="Leads"
        description={`${total} ${total === 1 ? 'business matches' : 'businesses match'}. Every record keeps its source and research date.`}
        actions={
          <>
            <button type="button" onClick={() => setImportOpen(true)} className="btn-secondary">
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
            <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add lead
            </button>
          </>
        }
      />

      <div className="panel overflow-hidden">
        {/* Filters */}
        <div className="space-y-3 border-b border-line p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-faint" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search"
                aria-label="Search leads by business, website or source"
                className="input pl-9"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-controls="lead-filters"
              className="btn-secondary md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
            <button
              type="button"
              aria-pressed={pendingReview}
              onClick={() => updateFilter('pendingReview', pendingReview ? '' : 'true')}
              className={`btn ${pendingReview ? 'bg-warn-soft text-warn ring-1 ring-warn/30' : 'border border-line-strong bg-white text-fg hover:bg-paper'}`}
              title="Unverified, pending review or needing correction"
            >
              Needs review
            </button>
            {activeFilterCount > 0 && (
              <button type="button" onClick={resetFilters} className="btn-ghost">
                <X className="h-4 w-4" />
                Clear filters ({activeFilterCount})
              </button>
            )}
            {selectedIds.length === 0 && (
              <Link to={exportHref} className="btn-ghost ml-auto">
                <FileText className="h-4 w-4" />
                Export all {total} matching
              </Link>
            )}
          </div>

          <div id="lead-filters" className={`${filtersOpen ? 'grid' : 'hidden'} grid-cols-1 gap-2 sm:grid-cols-2 md:grid md:grid-cols-4`}>
            <select value={industry} onChange={(e) => updateFilter('industry', e.target.value)} className="input" aria-label="Industry">
              <option value="">Any industry</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
            <select value={location} onChange={(e) => updateFilter('location', e.target.value)} className="input" aria-label="Location">
              <option value="">Any location</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            <select value={serviceCategoryId} onChange={(e) => updateFilter('serviceCategoryId', e.target.value)} className="input" aria-label="Service need">
              <option value="">Any service need</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <select value={status} onChange={(e) => updateFilter('status', e.target.value)} className="input" aria-label="Stage">
              <option value="">Any stage</option>
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <select
              value={pendingReview ? '' : verificationStatus}
              disabled={pendingReview}
              onChange={(e) => updateFilter('verificationStatus', e.target.value)}
              className="input"
              aria-label="Verification"
            >
              <option value="">Any verification</option>
              {VERIFICATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <select value={archived} onChange={(e) => updateFilter('archived', e.target.value)} className="input" aria-label="Archive">
              <option value="active">Active only</option>
              <option value="archived">Archived only</option>
              <option value="all">Active and archived</option>
            </select>
            <label className="input flex items-center gap-2 py-0 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <span className="shrink-0 text-[13px] text-fg-muted">Researched from</span>
              <input type="date" value={fromDate} onChange={(e) => updateFilter('fromDate', e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-[14px] outline-none" />
            </label>
            <label className="input flex items-center gap-2 py-0 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <span className="shrink-0 text-[13px] text-fg-muted">to</span>
              <input type="date" value={toDate} onChange={(e) => updateFilter('toDate', e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-[14px] outline-none" />
            </label>
          </div>
        </div>

        {/* Selection bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-brand-soft px-4 py-3 text-[13px]">
            <span className="font-medium text-brand-ink">
              {selectedIds.length} {selectedIds.length === 1 ? 'lead' : 'leads'} selected
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setSelectedIds([])} className="btn-ghost py-2">
                Clear
              </button>
              <button type="button" onClick={() => navigate(`/reports?ids=${selectedIds.join(',')}`)} className="btn-primary py-2">
                <Download className="h-4 w-4" />
                Review export ({selectedIds.length})
              </button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="border-b border-bad/20 bg-bad-soft px-4 py-3 text-[13px] text-bad">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-paper" />
            ))}
          </div>
        ) : leads.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <p className="font-medium">No leads match these filters</p>
            <p className="mt-1 text-fg-muted">Clear a filter, or add the business as a new lead.</p>
          </div>
        ) : (
          <>
            {/* Phone: one card per lead */}
            <ul className="divide-y divide-line md:hidden">
              {leads.map((lead) => (
                <li key={lead.id} className={`flex gap-3 px-4 py-4 ${selectedIds.includes(lead.id) ? 'bg-brand-soft/50' : ''}`}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(lead.id)}
                    onChange={() => toggleSelect(lead.id)}
                    aria-label={`Select ${lead.businessName}`}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/leads/${lead.id}`} className="font-medium text-fg hover:text-brand">
                        {lead.businessName}
                      </Link>
                      {lead.isArchived && <ArchivedBadge />}
                    </div>
                    <p className="mt-1 text-[12px] text-fg-muted">
                      {lead.industry} · {lead.location}
                      {lead.isSampleData && <> · <SampleDataBadge /></>}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <LeadStatusBadge status={lead.status} />
                      <VerificationBadge status={lead.verificationStatus} />
                    </div>
                    <SourceCite stacked name={lead.sourceName} url={lead.sourceUrl} date={lead.researchDate} meta={notesLabel(lead)} className="mt-2" />
                  </div>
                </li>
              ))}
            </ul>

            {/* Tablet and desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table min-w-[860px]">
                <thead>
                  <tr>
                    <th className="w-10">
                      <input
                        type="checkbox"
                        checked={leads.length > 0 && leads.every((l) => selectedIds.includes(l.id))}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all leads on this page"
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
                  {leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className={`cursor-pointer ${selectedIds.includes(lead.id) ? 'bg-brand-soft/50' : ''}`}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('a,input,button')) return;
                        navigate(`/leads/${lead.id}`);
                      }}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.businessName}`}
                          className="h-4 w-4 accent-brand"
                        />
                      </td>
                      <td className="max-w-[300px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/leads/${lead.id}`} className="font-medium text-fg hover:text-brand">
                            {lead.businessName}
                          </Link>
                          {lead.isArchived && <ArchivedBadge />}
                        </div>
                        <p className="mt-1 text-[12px] text-fg-muted">
                          {lead.industry} · {lead.location}
                          {lead.isSampleData && <> · <SampleDataBadge /></>}
                        </p>
                        {lead.websiteUrl && (
                          <a href={lead.websiteUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12px] text-brand hover:underline">
                            {lead.normalizedDomain || lead.websiteUrl}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                      <td>
                        <div className="flex max-w-[220px] flex-wrap gap-1">
                          {lead.serviceNeeds.length === 0 && <span className="text-fg-faint">None tagged</span>}
                          {lead.serviceNeeds.map((sn) => (
                            <span key={sn.id} className="rounded-md bg-paper px-2 py-1 text-[12px] text-fg-muted">
                              {sn.serviceCategory.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td><LeadStatusBadge status={lead.status} /></td>
                      <td><VerificationBadge status={lead.verificationStatus} /></td>
                      <td className="max-w-[260px]">
                        <SourceCite stacked name={lead.sourceName} url={lead.sourceUrl} date={lead.researchDate} meta={notesLabel(lead)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-fg-muted">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => updateFilter('page', String(page - 1))} className="btn-secondary py-2">
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button type="button" disabled={page >= totalPages} onClick={() => updateFilter('page', String(page + 1))} className="btn-secondary py-2">
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <LeadFormModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => fetchLeads()} categories={categories} />
      <CsvImportModal open={importOpen} onClose={() => setImportOpen(false)} onImported={() => fetchLeads()} />
    </div>
  );
}
