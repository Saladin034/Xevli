import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DropZone } from '../components/converter/DropZone';
import { ArrowLeft, Crown, Lock, FileImage, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';
import { PDFDocument } from 'pdf-lib';

interface ImgItem {
  id: string;
  file: File;
  preview: string;
  width: number;
  height: number;
  status: 'pending' | 'converting' | 'completed' | 'error';
  error?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

async function fileToUint8Array(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

export function ImagesToPDF() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [items, setItems] = useState<ImgItem[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('portrait');
  const [margins, setMargins] = useState('normal');
  const [fitting, setFitting] = useState('fit');
  const [converting, setConverting] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; pageCount: number } | null>(null);
  const itemsRef = useRef<ImgItem[]>([]);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => {
    return () => {
      itemsRef.current.forEach(item => { if (item.preview) URL.revokeObjectURL(item.preview); });
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, []);

  const maxFiles = getMaxFilesPerBatch();

  const addFiles = useCallback(async (newFiles: File[]) => {
    const errors: Record<string, string> = {};
    const validFiles: File[] = [];
    const currentCount = items.length;
    for (const file of newFiles) {
      if (validFiles.length + currentCount >= maxFiles) { errors[file.name] = `Batch limit reached (${maxFiles} files max)`; continue; }
      const sizeError = getFileSizeLimitError();
      if (sizeError) { errors[file.name] = sizeError; continue; }
      if (!file.type.startsWith('image/')) { errors[file.name] = 'File must be an image'; continue; }
      validFiles.push(file);
    }
    if (Object.keys(errors).length > 0) setFileErrors(prev => ({ ...prev, ...errors }));
    const newItems: ImgItem[] = [];
    for (const file of validFiles) {
      let dims = { width: 0, height: 0 };
      try { dims = await getImageDimensions(file); } catch { /* ignore */ }
      newItems.push({ id: `${Date.now()}-${Math.random()}`, file, preview: URL.createObjectURL(file), width: dims.width, height: dims.height, status: 'pending' });
    }
    setItems(prev => [...prev, ...newItems]);
    setResult(null);
  }, [items.length, license]);

  const removeFile = useCallback((id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter(i => i.id !== id);
    });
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

  const createPDF = useCallback(async () => {
    if (items.length === 0) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    setConverting(true);
    setResult(null);
    try {
      const pdfDoc = await PDFDocument.create();
      const pageSizes: Record<string, [number, number]> = {
        a4: [595.28, 841.89],
        letter: [612, 792],
        legal: [612, 1008],
      };

      for (const item of items) {
        let pageWidth: number, pageHeight: number;
        if (pageSize === 'original') {
          pageWidth = item.width || 595;
          pageHeight = item.height || 842;
        } else {
          const [pw, ph] = pageSizes[pageSize] || pageSizes.a4;
          pageWidth = orientation === 'landscape' ? ph : pw;
          pageHeight = orientation === 'landscape' ? pw : ph;
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const imgBytes = await fileToUint8Array(item.file);
        let image;
        if (item.file.type === 'image/png') {
          image = await pdfDoc.embedPng(imgBytes);
        } else {
          image = await pdfDoc.embedJpg(imgBytes);
        }

        const marginMap: Record<string, number> = { none: 0, small: 20, normal: 40, large: 60 };
        const m = marginMap[margins] || 40;
        const availW = pageWidth - m * 2;
        const availH = pageHeight - m * 2;
        const imgAspect = image.width / image.height;
        const boxAspect = availW / availH;

        let drawW: number, drawH: number;
        if (fitting === 'fit') {
          if (imgAspect > boxAspect) { drawW = availW; drawH = availW / imgAspect; }
          else { drawH = availH; drawW = availH * imgAspect; }
        } else {
          if (imgAspect > boxAspect) { drawH = availH; drawW = availH * imgAspect; }
          else { drawW = availW; drawH = availW / imgAspect; }
        }

        const x = m + (availW - drawW) / 2;
        const y = m + (availH - drawH) / 2;
        page.drawImage(image, { x, y, width: drawW, height: drawH });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url, pageCount: pdfDoc.getPageCount() });
    } catch (err: any) {
      alert('PDF creation failed: ' + (err?.message || 'Unknown error'));
    }
    setConverting(false);
  }, [items, pageSize, orientation, margins, fitting]);

  const downloadPDF = useCallback(() => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = 'images.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [result]);

  const reset = useCallback(() => {
    items.forEach(i => { if (i.preview) URL.revokeObjectURL(i.preview); });
    if (result?.url) URL.revokeObjectURL(result.url);
    setItems([]);
    setResult(null);
    setFileErrors({});
  }, [items, result]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/pdf" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><FileImage className="h-6 w-6 text-primary-600" /> Images to PDF</h1>
          <p className="text-gray-500 dark:text-gray-400">Combine multiple images into a single PDF document</p>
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
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item, idx) => (
                <div key={item.id} className="relative bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 p-2">
                  <div className="aspect-square bg-gray-100 dark:bg-gray-900 flex items-center justify-center overflow-hidden rounded">
                    <img src={item.preview} alt={item.file.name} className="max-w-full max-h-full object-contain" />
                  </div>
                  <p className="text-xs font-medium text-gray-900 dark:text-white truncate mt-1">{item.file.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(item.file.size)} • {item.width}×{item.height}</p>
                  <div className="flex gap-1 mt-1">
                    {idx > 0 && <button onClick={() => moveFile(item.id, 'up')} className="text-xs text-primary-600 hover:underline">↑</button>}
                    {idx < items.length - 1 && <button onClick={() => moveFile(item.id, 'down')} className="text-xs text-primary-600 hover:underline">↓</button>}
                    <button onClick={() => removeFile(item.id)} className="text-xs text-red-500 hover:underline ml-auto">Remove</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Page Size</label>
                <select value={pageSize} onChange={e => setPageSize(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value="a4">A4</option>
                  <option value="letter">Letter</option>
                  <option value="legal">Legal</option>
                  <option value="original">Original Image Size</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Orientation</label>
                <select value={orientation} onChange={e => setOrientation(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Margins</label>
                <select value={margins} onChange={e => setMargins(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value="none">None</option>
                  <option value="small">Small</option>
                  <option value="normal">Normal</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fitting</label>
                <select value={fitting} onChange={e => setFitting(e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                  <option value="fit">Fit to page</option>
                  <option value="fill">Fill page</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <Button onClick={createPDF} disabled={converting || items.length === 0} className="flex-1">
                {converting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating PDF...</> : 'Create PDF'}
              </Button>
              <Button variant="secondary" onClick={reset}>Reset</Button>
              <Button variant="ghost" onClick={() => { items.forEach(i => { if (i.preview) URL.revokeObjectURL(i.preview); }); setItems([]); setResult(null); }} className="text-red-500">Remove All</Button>
            </div>
          </>
        )}

        {result && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-sm text-green-700 dark:text-green-300">✓ PDF created — {result.pageCount} page{result.pageCount !== 1 ? 's' : ''}, {formatFileSize(result.blob.size)}</p>
            <Button onClick={downloadPDF} className="mt-2">
              <Download className="h-4 w-4 mr-1" /> Download PDF
            </Button>
          </div>
        )}
      </Card>

      {!isPro && (
        <Card padding="lg" className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-primary-800 dark:text-primary-200">Unlock Pro Features</h3>
              <p className="text-sm text-primary-700 dark:text-primary-300">100 files/batch, 100MB/file, advanced controls, priority support</p>
            </div>
            <Link to="/pricing"><Button variant="secondary" size="sm"><Crown className="h-4 w-4 mr-1" />Upgrade</Button></Link>
          </div>
        </Card>
      )}
    </div>
  );
}



