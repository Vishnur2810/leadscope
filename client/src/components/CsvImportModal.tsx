import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../services/api';
import { CsvImportResult } from '../types';
import { Dialog } from './Dialog';

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

const SAMPLE_CSV = `businessName,websiteUrl,industry,location,sourceName,sourceUrl,researchDate,publicContactEmail,serviceCategories
Aurora MedTech Systems,https://auroramedtech.example.org,Healthcare Tech,Bengaluru India,India HealthTech Index,https://healthtech.example.org/aurora,2026-12-08,info@auroramedtech.example.org,Software Development;UI/UX Design
Coastal Freight Solutions,https://coastalfreight.example.org,Logistics,Chennai India,Port Trade Directory,https://porttrade.example.org/coastal,2026-12-08,enquiries@coastalfreight.example.org,Website Development;AI Solutions`;

export function CsvImportModal({ open, onClose, onImported }: Props) {
  const [csvText, setCsvText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  if (!open) return null;

  /** A ready-to-fill CSV with the expected headers and one example row. */
  const downloadTemplate = () => {
    const blob = new Blob([`${SAMPLE_CSV.split('\n').slice(0, 2).join('\n')}\n`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leadscope-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setResult(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) {
      setError('Choose a CSV file or paste CSV rows first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.importCsv(csvText, skipDuplicates);
      setResult(res);
      if (res.summary.createdCount > 0) onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed. Check the file and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      title="Import leads from CSV"
      description="Imported leads start as unverified and keep the source from each row"
      onClose={onClose}
      dirty={Boolean(csvText.trim()) && !result}
      discardLabel="Discard these rows?"
      footer={(requestClose) => (
        <>
          <button type="button" onClick={requestClose} className="btn-secondary">{result ? 'Done' : 'Cancel'}</button>
          <button type="submit" form="csv-form" disabled={submitting || !csvText.trim()} className="btn-primary">
            {submitting ? 'Importing…' : 'Import leads'}
          </button>
        </>
      )}
    >
      <form id="csv-form" onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="btn-secondary cursor-pointer">
            <Upload className="h-4 w-4" />
            Choose CSV file
            <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="sr-only" />
          </label>
          {fileName && <span className="min-w-0 flex-1 truncate text-[13px] text-fg-muted">{fileName}</span>}
          <div className="flex items-center gap-4">
            <button type="button" onClick={downloadTemplate} className="text-[13px] font-medium text-brand hover:underline">
              Download template
            </button>
            <button type="button" onClick={() => { setCsvText(SAMPLE_CSV); setFileName(null); setResult(null); }} className="text-[13px] font-medium text-brand hover:underline">
              Use example rows
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="csv" className="field-label">Or paste rows</label>
          <textarea
            id="csv"
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="businessName,industry,location,sourceName,sourceUrl,researchDate"
            className="input font-mono text-[12px]"
          />
          <p className="field-hint">Required columns: businessName, industry, location, sourceName, sourceUrl, researchDate</p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[14px]">
          <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} className="h-4 w-4 accent-brand" />
          Skip rows that match a lead you already have (including archived)
        </label>

        {error && <div role="alert" className="rounded-lg border border-bad/30 bg-bad-soft px-3 py-3 text-[13px] text-bad">{error}</div>}

        {result && (
          <div role="status" className="rounded-lg border border-line bg-paper px-4 py-3 text-[13px]">
            <p className="font-medium">
              {result.summary.createdCount} imported · {result.summary.skippedDuplicatesCount} skipped as duplicates · {result.summary.errorCount} with errors
            </p>
            {result.duplicates.length > 0 && (
              <ul className="mt-2 space-y-1 text-fg-muted">
                {result.duplicates.map((d) => (
                  <li key={d.rowNumber}>
                    Row {d.rowNumber}, {d.businessName}: matches {d.matches.map((m) => `${m.businessName}${m.isArchived ? ' (archived)' : ''}`).join(', ')}
                  </li>
                ))}
              </ul>
            )}
            {result.errors.length > 0 && (
              <ul className="mt-2 space-y-1 text-bad">
                {result.errors.map((err) => (
                  <li key={err.rowNumber}>Row {err.rowNumber}: {err.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </Dialog>
  );
}
