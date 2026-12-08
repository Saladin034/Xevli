import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DropZone } from '../components/converter/DropZone';
import { ArrowLeft, Crown, Lock, Layers, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';
import { PDFDocument } from 'pdf-lib';

interface PdfItem {
  id: string;
  file: File;
  pageCount: number;
  status: 'loading' | 'ready' | 'error';
  error?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export function PDFMerger() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [items, setItems] = useState<PdfItem[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [merging, setMerging] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; pageCount: number } | null>(null);
  const itemsRef = useRef<PdfItem[]>([]);
  useEffect(() => { itemsRef.current = items; }, [items]);

  const maxFiles = getMaxFilesPerBatch();

  const addFiles = useCallback(async (newFiles: File[]) => {
    const errors: Record<string, string> = {};
    const validFiles: File[] = [];
    const currentCount = items.length;
    for (const file of newFiles) {
      if (validFiles.length + currentCount >= maxFiles) { errors[file.name] = `Batch limit reached (${maxFiles} files max)`; continue; }
      const sizeError = getFileSizeLimitError();
      if (sizeError) { errors[file.name] = sizeError; continue; }
      if (file.type !== 'application/pdf') { errors[file.name] = 'File must be a PDF'; continue; }
      validFiles.push(file);
    }
    if (Object.keys(errors).length > 0) setFileErrors(prev => ({ ...prev, ...errors }));

    for (const file of validFiles) {
      const id = `${Date.now()}-${Math.random()}`;
      setItems(prev => [...prev, { id, file, pageCount: 0, status: 'loading' }]);
      try {
        const pc = await getPdfPageCount(file);
        setItems(prev => prev.map(i => i.id === id ? { ...i, pageCount: pc, status: 'ready' } : i));
      } catch (err: any) {
        setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'error', error: err?.message || 'Failed to read PDF' } : i));
      }
    }
    setResult(null);
  }, [items.length, license]);

  const removeFile = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
    setResult(null);
  }, []);

  const moveFile = useCallback((id: string, direction: 'up' | 'down') => {
    setItems(prev => {
      const idx = prev.findIndex(i => i.id === id);
      if (idx < 0) return prev;
      const newIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  }, []);

  const mergePDFs = useCallback(async () => {
    if (items.length < 2) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    setMerging(true);
    setResult(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of items) {
        if (item.status !== 'ready') throw new Error(`${item.file.name} is not ready`);
        const bytes = await item.file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach(p => merged.addPage(p));
      }
      const pdfBytes = await merged.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url, pageCount: merged.getPageCount() });
    } catch (err: any) {
      alert('Merge failed: ' + (err?.message || 'Unknown error'));
    }
    setMerging(false);
  }, [items]);

  const downloadPDF = useCallback(() => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = 'merged.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [result]);

  const reset = useCallback(() => {
    setItems([]);
    setResult(null);
    setFileErrors({});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/pdf" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><Layers className="h-6 w-6 text-primary-600" /> PDF Merger</h1>
          <p className="text-gray-500 dark:text-gray-400">Combine multiple PDF files into one document</p>
        </div>
        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${isPro ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}>
          {isPro ? <Crown className="h-3 w-3" /> : <Lock className="h-3 w-3" />} {isPro ? 'Pro' : 'Free'}
        </span>
      </div>

      {Object.keys(fileErrors).length > 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            {Object.entries(fileErrors).map(([fileName, error]) => (<li key={fileName}>{fileName}: {error}</li>))}
          </ul>
        </div>
      )}

      <Card padding="lg">
        <DropZone files={items} onFilesAdd={addFiles} onFileRemove={removeFile} onFileRetry={() => {}} maxFiles={maxFiles} disabled={false} />
        <div className="mt-3 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
          <span>Batch limit: {items.length}/{maxFiles} files</span>
          <span>Max file size: {license.features.maxFileSizeMB} MB</span>
        </div>

        {items.length > 0 && (
          <>
            <div className="mt-4 space-y-2">
              {items.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.file.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(item.file.size)} • {item.status === 'ready' ? `${item.pageCount} pages` : item.status === 'loading' ? 'Loading...' : item.error}</p>
                  </div>
                  <div className="flex gap-1">
                    {idx > 0 && <button onClick={() => moveFile(item.id, 'up')} className="text-xs text-primary-600 hover:underline px-1">↑</button>}
                    {idx < items.length - 1 && <button onClick={() => moveFile(item.id, 'down')} className="text-xs text-primary-600 hover:underline px-1">↓</button>}
                    <Button variant="ghost" size="sm" onClick={() => removeFile(item.id)} className="text-red-500"><X className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-3">
              <Button onClick={mergePDFs} disabled={merging || items.length < 2 || items.some(i => i.status !== 'ready')} className="flex-1">
                {merging ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Merging...</> : 'Merge PDFs'}
              </Button>
              <Button variant="secondary" onClick={reset}>Reset</Button>
              <Button variant="ghost" onClick={() => { setItems([]); setResult(null); setFileErrors({}); }} className="text-red-500">Remove All</Button>
            </div>
          </>
        )}

        {result && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-sm text-green-700 dark:text-green-300">✓ Merged PDF — {result.pageCount} pages, {formatFileSize(result.blob.size)}</p>
            <Button onClick={downloadPDF} className="mt-2"><Download className="h-4 w-4 mr-1" /> Download Merged PDF</Button>
          </div>
        )}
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



