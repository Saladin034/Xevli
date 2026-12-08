import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Crown, Lock, FileImage, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip from 'jszip';
import { DropZone } from '../components/converter/DropZone';

// Configure worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

interface ImgResult { id: string; pageNum: number; url: string; blob: Blob; width: number; height: number; }

export function PDFToImages() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(0.9);
  const [dpi, setDpi] = useState(150);
  const [rangeInput, setRangeInput] = useState('');
  const [converting, setConverting] = useState(false);
  const [results, setResults] = useState<ImgResult[]>([]);
  const [progress, setProgress] = useState(0);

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
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      setFile(f);
      setPageCount(pdf.numPages);
      setRangeInput(`1-${pdf.numPages}`);
      setResults([]);
    } catch (err: any) {
      setFileError(err?.message || 'Failed to read PDF');
    }
    setLoading(false);
  }, [license]);

  const parseRanges = (input: string, total: number): number[] => {
    const pages = new Set<number>();
    input.split(',').map(s => s.trim()).filter(Boolean).forEach(part => {
      if (part.includes('-')) {
        const [a, b] = part.split('-').map(s => parseInt(s.trim(), 10));
        if (!isNaN(a) && !isNaN(b)) for (let i = Math.max(1, a); i <= Math.min(total, b); i++) pages.add(i);
      } else {
        const n = parseInt(part, 10);
        if (!isNaN(n) && n >= 1 && n <= total) pages.add(n);
      }
    });
    return Array.from(pages).sort((a, b) => a - b);
  };

  const convert = useCallback(async () => {
    if (!file) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    const pages = parseRanges(rangeInput, pageCount);
    if (pages.length === 0) { alert('No pages selected'); return; }
    setConverting(true);
    setResults([]);
    setProgress(0);
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      const scale = dpi / 72;
      const out: ImgResult[] = [];
      for (let i = 0; i < pages.length; i++) {
        const pageNum = pages[i];
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not supported');
        if (format === 'jpeg') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        await page.render({ canvasContext: ctx, viewport }).promise;
        const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), mime, quality);
        });
        const url = URL.createObjectURL(blob);
        out.push({ id: `${pageNum}`, pageNum, url, blob, width: canvas.width, height: canvas.height });
        setProgress(Math.round(((i + 1) / pages.length) * 100));
      }
      setResults(out);
    } catch (err: any) {
      alert('Conversion failed: ' + (err?.message || 'Unknown error'));
    }
    setConverting(false);
  }, [file, rangeInput, pageCount, format, quality, dpi]);

  const downloadOne = useCallback((r: ImgResult) => {
    const a = document.createElement('a');
    a.href = r.url;
    const baseName = file?.name.replace(/\.[^/.]+$/, '') || 'document';
    a.download = `${baseName}-page-${r.pageNum}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [file, format]);

  const downloadAll = useCallback(async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    const baseName = file?.name.replace(/\.[^/.]+$/, '') || 'document';
    results.forEach(r => {
      zip.file(`${baseName}-page-${r.pageNum}.${format}`, r.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}-images.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [results, file, format]);

  const reset = useCallback(() => {
    results.forEach(r => URL.revokeObjectURL(r.url));
    setFile(null); setPageCount(0); setFileError(null); setResults([]); setRangeInput('');
  }, [results]);

  useEffect(() => {
    return () => { results.forEach(r => URL.revokeObjectURL(r.url)); };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/pdf" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><FileImage className="h-6 w-6 text-primary-600" /> PDF to Images</h1>
          <p className="text-gray-500 dark:text-gray-400">Convert PDF pages to JPG or PNG images</p>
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Format</label>
                <select value={format} onChange={e => setFormat(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value="png">PNG</option>
                  <option value="jpeg">JPG</option>
                </select>
              </div>
              {format === 'jpeg' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quality: {Math.round(quality * 100)}%</label>
                  <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resolution</label>
                <select value={dpi} onChange={e => setDpi(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value={72}>72 DPI</option>
                  <option value={150}>150 DPI</option>
                  <option value={200}>200 DPI</option>
                  <option value={300}>300 DPI</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pages (e.g. 1-3, 5)</label>
                <input type="text" value={rangeInput} onChange={e => setRangeInput(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
              </div>
            </div>

            <Button onClick={convert} disabled={converting} className="w-full">
              {converting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Converting... {progress}%</> : 'Convert to Images'}
            </Button>

            {results.length > 0 && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
                  {results.map(r => (
                    <div key={r.id} className="bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 p-2">
                      <div className="aspect-square bg-gray-100 dark:bg-gray-900 flex items-center justify-center overflow-hidden rounded">
                        <img src={r.url} alt={`Page ${r.pageNum}`} className="max-w-full max-h-full object-contain" />
                      </div>
                      <p className="text-xs font-medium text-gray-900 dark:text-white mt-1">Page {r.pageNum}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{r.width}×{r.height} • {formatFileSize(r.blob.size)}</p>
                      <Button variant="secondary" size="sm" className="w-full mt-1" onClick={() => downloadOne(r)}>
                        <Download className="h-3 w-3 mr-1" /> Download
                      </Button>
                    </div>
                  ))}
                </div>
                {results.length > 1 && (
                  <Button onClick={downloadAll} className="w-full mt-3">
                    <Download className="h-4 w-4 mr-1" /> Download All as ZIP
                  </Button>
                )}
              </>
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



