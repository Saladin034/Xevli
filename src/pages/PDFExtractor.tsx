import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Crown, Lock, Scissors, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../components/converter/DropZone';

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function parsePageRanges(input: string, totalPages: number): number[] {
  const pages = new Set<number>();
  const parts = input.split(',').map(s => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(s => parseInt(s.trim(), 10));
      if (isNaN(a) || isNaN(b)) continue;
      for (let i = Math.max(1, a); i <= Math.min(totalPages, b); i++) pages.add(i);
    } else {
      const n = parseInt(part, 10);
      if (!isNaN(n) && n >= 1 && n <= totalPages) pages.add(n);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

export function PDFExtractor() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rangeInput, setRangeInput] = useState('');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<'all' | 'range' | 'individual'>('all');
  const [extracting, setExtracting] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; pageCount: number } | null>(null);

  const handleFile = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (f.type !== 'application/pdf') { setFileError('File must be a PDF'); return; }
    const sizeError = getFileSizeLimitError();
    if (sizeError) { setFileError(sizeError); return; }
    setFileError(null);
    setLoading(true);
    try {
      const bytes = await f.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setFile(f);
      setPageCount(doc.getPageCount());
      setRangeInput(`1-${doc.getPageCount()}`);
      setSelectedPages(new Set(Array.from({ length: doc.getPageCount() }, (_, i) => i + 1)));
      setResult(null);
    } catch (err: any) {
      setFileError(err?.message || 'Failed to read PDF');
    }
    setLoading(false);
  }, [license]);

  const togglePage = useCallback((n: number) => {
    setSelectedPages(prev => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n); else next.add(n);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedPages(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)));
  }, [pageCount]);

  const clearSelection = useCallback(() => setSelectedPages(new Set()), []);

  const getPagesToExtract = useCallback((): number[] => {
    if (mode === 'all') return Array.from({ length: pageCount }, (_, i) => i + 1);
    if (mode === 'range') return parsePageRanges(rangeInput, pageCount);
    return Array.from(selectedPages).sort((a, b) => a - b);
  }, [mode, pageCount, rangeInput, selectedPages]);

  const extract = useCallback(async () => {
    if (!file) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    const pages = getPagesToExtract();
    if (pages.length === 0) { alert('No pages selected'); return; }
    setExtracting(true);
    setResult(null);
    try {
      const bytes = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, pages.map(p => p - 1));
      copied.forEach(p => newDoc.addPage(p));
      const pdfBytes = await newDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url, pageCount: newDoc.getPageCount() });
    } catch (err: any) {
      alert('Extraction failed: ' + (err?.message || 'Unknown error'));
    }
    setExtracting(false);
  }, [file, getPagesToExtract]);

  const download = useCallback(() => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = 'extracted.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [result]);

  const reset = useCallback(() => {
    setFile(null); setPageCount(0); setFileError(null); setResult(null);
    setSelectedPages(new Set()); setRangeInput('');
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/pdf" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><Scissors className="h-6 w-6 text-primary-600" /> PDF Extractor</h1>
          <p className="text-gray-500 dark:text-gray-400">Extract or remove pages from PDF documents</p>
        </div>
        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${isPro ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}>
          {isPro ? <Crown className="h-3 w-3" /> : <Lock className="h-3 w-3" />} {isPro ? 'Pro' : 'Free'}
        </span>
      </div>

      {fileError && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-700 dark:text-amber-300">{fileError}</div>
      )}

      <Card padding="lg">
        {!file ? (
          <DropZone files={[]} onFilesAdd={handleFile} onFileRemove={() => {}} onFileRetry={() => {}} maxFiles={1} disabled={false} />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(file.size)} • {pageCount} pages</p>
              </div>
              <Button variant="ghost" size="sm" onClick={reset} className="text-red-500"><X className="h-4 w-4" /></Button>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setMode('all')} className={`px-3 py-1.5 rounded-lg text-sm ${mode === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>All Pages</button>
              <button onClick={() => setMode('range')} className={`px-3 py-1.5 rounded-lg text-sm ${mode === 'range' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>Page Ranges</button>
              <button onClick={() => setMode('individual')} className={`px-3 py-1.5 rounded-lg text-sm ${mode === 'individual' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>Individual Pages</button>
            </div>

            {mode === 'range' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Page ranges (e.g. 1-5, 7, 9-12)</label>
                <input type="text" value={rangeInput} onChange={e => setRangeInput(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white" />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Will extract: {getPagesToExtract().join(', ') || 'none'}</p>
              </div>
            )}

            {mode === 'individual' && (
              <div>
                <div className="flex gap-2 mb-2">
                  <Button variant="secondary" size="sm" onClick={selectAll}>Select All</Button>
                  <Button variant="secondary" size="sm" onClick={clearSelection}>Clear Selection</Button>
                </div>
                <div className="grid grid-cols-8 sm:grid-cols-12 gap-1 max-h-48 overflow-y-auto">
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
                    <button key={n} onClick={() => togglePage(n)} className={`px-2 py-1 text-xs rounded ${selectedPages.has(n) ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button onClick={extract} disabled={extracting} className="flex-1">
                {extracting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Extracting...</> : 'Extract Pages'}
              </Button>
              <Button variant="secondary" onClick={reset}>Reset</Button>
            </div>

            {result && (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-sm text-green-700 dark:text-green-300">✓ Extracted {result.pageCount} page{result.pageCount !== 1 ? 's' : ''} — {formatFileSize(result.blob.size)}</p>
                <Button onClick={download} className="mt-2"><Download className="h-4 w-4 mr-1" /> Download Extracted PDF</Button>
              </div>
            )}
          </div>
        )}
        {loading && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Loading PDF...</p>}
      </Card>

      {!isPro && (
        <Card padding="lg" className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between">
            <div><h3 className="font-semibold text-primary-800 dark:text-primary-200">Unlock Pro Features</h3><p className="text-sm text-primary-700 dark:text-primary-300">100 files/batch, 100MB/file, all PDF tools, priority support</p></div>
            <Link to="/pricing"><Button variant="secondary" size="sm"><Crown className="h-4 w-4 mr-1" />Upgrade</Button></Link>
          </div>
        </Card>
      )}
    </div>
  );
}



