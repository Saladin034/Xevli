import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DropZone } from '../components/converter/DropZone';
import { ArrowLeft, Crown, Lock, Zap, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';

interface CompItem {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'compressing' | 'completed' | 'error';
  result?: { blob: Blob; url: string; width: number; height: number };
  error?: string;
  width?: number;
  height?: number;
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

async function compressImage(file: File, quality: number, outputFormat: string): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Canvas not supported')); return; }
      if (outputFormat === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const mime = outputFormat === 'jpeg' ? 'image/jpeg' : outputFormat === 'webp' ? 'image/webp' : file.type;
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url);
        if (!blob) { reject(new Error('Compression failed')); return; }
        resolve({ blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height });
      }, mime, quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

export function ImageCompressor() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [items, setItems] = useState<CompItem[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [quality, setQuality] = useState(0.8);
  const [outputFormat, setOutputFormat] = useState<'original' | 'jpeg' | 'webp'>('original');
  const [compressing, setCompressing] = useState(false);
  const itemsRef = useRef<CompItem[]>([]);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => {
    return () => {
      itemsRef.current.forEach(item => {
        if (item.preview) URL.revokeObjectURL(item.preview);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
      });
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
    const newItems: CompItem[] = [];
    for (const file of validFiles) {
      let dims = { width: 0, height: 0 };
      try { dims = await getImageDimensions(file); } catch { /* ignore */ }
      newItems.push({ id: `${Date.now()}-${Math.random()}`, file, preview: URL.createObjectURL(file), status: 'pending', width: dims.width, height: dims.height });
    }
    setItems(prev => [...prev, ...newItems]);
  }, [items.length, license]);

  const removeFile = useCallback((id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item) { if (item.preview) URL.revokeObjectURL(item.preview); if (item.result?.url) URL.revokeObjectURL(item.result.url); }
      return prev.filter(i => i.id !== id);
    });
  }, []);

  const compressAll = useCallback(async () => {
    if (compressing || items.length === 0) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    setCompressing(true);
    for (const item of items) {
      if (item.status === 'completed') continue;
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'compressing' } : i));
      try {
        const fmt = outputFormat === 'original' ? (item.file.type === 'image/png' ? 'png' : item.file.type === 'image/webp' ? 'webp' : 'jpeg') : outputFormat;
        const result = await compressImage(item.file, quality, fmt);
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'completed', result } : i));
      } catch (err: any) {
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: err?.message || 'Compression failed' } : i));
      }
    }
    setCompressing(false);
  }, [items, compressing, quality, outputFormat]);

  const downloadFile = useCallback((item: CompItem) => {
    if (!item.result) return;
    const a = document.createElement('a');
    a.href = item.result.url;
    const ext = outputFormat === 'original' ? item.file.name.split('.').pop() : outputFormat === 'jpeg' ? 'jpg' : outputFormat;
    const baseName = item.file.name.replace(/\.[^/.]+$/, '');
    a.download = `${baseName}_compressed.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [outputFormat]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/image" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><Zap className="h-6 w-6 text-primary-600" /> Image Compressor</h1>
          <p className="text-gray-500 dark:text-gray-400">Reduce image file sizes while maintaining visual quality</p>
        </div>
        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${isPro ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}>
          {isPro ? <Crown className="h-3 w-3" /> : <Lock className="h-3 w-3" />} {isPro ? 'Pro' : 'Free'}
        </span>
      </div>

      {Object.keys(fileErrors).length > 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            {Object.entries(fileErrors).map(([fileName, error]) => (
              <li key={fileName}>{fileName}: {error}</li>
            ))}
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
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quality: {Math.round(quality * 100)}%</label>
                <input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Output Format</label>
                <select value={outputFormat} onChange={e => setOutputFormat(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                  <option value="original">Keep Original</option>
                  <option value="jpeg">JPG</option>
                  <option value="webp">WebP</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {items.map((item) => (
                <div key={item.id} className="relative bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                  <div className="aspect-square bg-gray-100 dark:bg-gray-900 flex items-center justify-center overflow-hidden">
                    <img src={item.result?.url || item.preview} alt={item.file.name} className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{item.file.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(item.file.size)}{item.width ? ` • ${item.width}×${item.height}` : ''}</p>
                    {item.status === 'compressing' && <p className="text-xs text-primary-600 mt-1">Compressing...</p>}
                    {item.status === 'completed' && item.result && (
                      <>
                        <p className="text-xs text-green-600 mt-1">✓ {formatFileSize(item.result.blob.size)} ({Math.round((1 - item.result.blob.size / item.file.size) * 100)}% saved)</p>
                        <Button variant="secondary" size="sm" className="w-full mt-1" onClick={() => downloadFile(item)}>
                          <Download className="h-3 w-3 mr-1" /> Download
                        </Button>
                      </>
                    )}
                    {item.status === 'error' && <p className="text-xs text-red-600 mt-1">✗ {item.error}</p>}
                  </div>
                  <button onClick={() => removeFile(item.id)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            <Button onClick={compressAll} disabled={compressing || items.length === 0} className="w-full">
              {compressing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Compressing...</> : 'Compress Image'}
            </Button>
          </div>
        )}
      </Card>

      {!isPro && (
        <Card padding="lg" className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-primary-800 dark:text-primary-200">Unlock Pro Features</h3>
              <p className="text-sm text-primary-700 dark:text-primary-300">100 files/batch, 100MB/file, custom dimensions, batch presets</p>
            </div>
            <Link to="/pricing"><Button variant="secondary" size="sm"><Crown className="h-4 w-4 mr-1" />Upgrade</Button></Link>
          </div>
        </Card>
      )}
    </div>
  );
}



