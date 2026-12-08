import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DropZone } from '../components/converter/DropZone';
import { ArrowLeft, Crown, Lock, Maximize2, Download, Loader2, X, RotateCcw } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';

interface ResizeItem {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'resizing' | 'completed' | 'error';
  result?: { blob: Blob; url: string; width: number; height: number };
  error?: string;
  origWidth: number;
  origHeight: number;
  width: number;
  height: number;
  lockAspect: boolean;
  preset: string;
}

const PRESETS: { label: string; w: number; h: number }[] = [
  { label: '1920 × 1080 (Full HD)', w: 1920, h: 1080 },
  { label: '1280 × 720 (HD)', w: 1280, h: 720 },
  { label: '1080 × 1080 (Square)', w: 1080, h: 1080 },
  { label: '1080 × 1920 (Portrait)', w: 1080, h: 1920 },
  { label: '800 × 600', w: 800, h: 600 },
  { label: 'Custom', w: 0, h: 0 },
];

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

async function resizeImage(file: File, width: number, height: number): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Canvas not supported')); return; }
      if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      const mime = file.type || 'image/png';
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url);
        if (!blob) { reject(new Error('Resize failed')); return; }
        resolve({ blob, url: URL.createObjectURL(blob), width, height });
      }, mime, 0.92);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

export function ImageResizer() {
  const { license } = useLicense();
  const isPro = useIsPro();
  const [items, setItems] = useState<ResizeItem[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [resizing, setResizing] = useState(false);
  const itemsRef = useRef<ResizeItem[]>([]);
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
    const newItems: ResizeItem[] = [];
    for (const file of validFiles) {
      let dims = { width: 800, height: 600 };
      try {
        const d = await getImageDimensions(file);
        dims = { width: d.width, height: d.height };
      } catch { /* ignore */ }
      newItems.push({
        id: `${Date.now()}-${Math.random()}`, file, preview: URL.createObjectURL(file),
        status: 'pending', origWidth: dims.width, origHeight: dims.height,
        width: dims.width, height: dims.height, lockAspect: true, preset: 'Custom',
      });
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

  const updateItem = useCallback((id: string, patch: Partial<ResizeItem>) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i));
  }, []);

  const handleWidthChange = useCallback((id: string, newW: number) => {
    setItems(prev => prev.map(i => {
      if (i.id !== id) return i;
      if (i.lockAspect && i.width > 0) {
        const ratio = i.origHeight / i.origWidth;
        return { ...i, width: newW, height: Math.round(newW * ratio) };
      }
      return { ...i, width: newW };
    }));
  }, []);

  const handleHeightChange = useCallback((id: string, newH: number) => {
    setItems(prev => prev.map(i => {
      if (i.id !== id) return i;
      if (i.lockAspect && i.height > 0) {
        const ratio = i.origWidth / i.origHeight;
        return { ...i, height: newH, width: Math.round(newH * ratio) };
      }
      return { ...i, height: newH };
    }));
  }, []);

  const handlePreset = useCallback((id: string, presetLabel: string) => {
    const preset = PRESETS.find(p => p.label === presetLabel);
    if (!preset || preset.label === 'Custom') {
      updateItem(id, { preset: presetLabel });
      return;
    }
    updateItem(id, { width: preset.w, height: preset.h, preset: presetLabel });
  }, [updateItem]);

  const resetDims = useCallback((id: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, width: i.origWidth, height: i.origHeight, preset: 'Custom' } : i));
  }, []);

  const resizeOne = useCallback(async (id: string) => {
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    const item = items.find(i => i.id === id);
    if (!item || item.width <= 0 || item.height <= 0) return;
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'resizing' } : i));
    try {
      const result = await resizeImage(item.file, item.width, item.height);
      setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'completed', result } : i));
    } catch (err: any) {
      setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'error', error: err?.message || 'Resize failed' } : i));
    }
  }, [items]);

  const resizeAll = useCallback(async () => {
    if (resizing) return;
    setResizing(true);
    for (const item of items) {
      if (item.status === 'completed') continue;
      if (item.width <= 0 || item.height <= 0) continue;
      await resizeOne(item.id);
    }
    setResizing(false);
  }, [items, resizing, resizeOne]);

  const downloadFile = useCallback((item: ResizeItem) => {
    if (!item.result) return;
    const a = document.createElement('a');
    a.href = item.result.url;
    const baseName = item.file.name.replace(/\.[^/.]+$/, '');
    a.download = `${baseName}_resized.${item.file.name.split('.').pop() || 'png'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  const downloadAll = useCallback(() => {
    items.filter(i => i.result).forEach(item => downloadFile(item));
  }, [items, downloadFile]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/image" className="text-gray-600 dark:text-gray-400"><ArrowLeft className="h-4 w-4" /></Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2"><Maximize2 className="h-6 w-6 text-primary-600" /> Image Resizer</h1>
          <p className="text-gray-500 dark:text-gray-400">Resize images to custom dimensions or use presets</p>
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

        {items.map((item) => (
          <div key={item.id} className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="aspect-video bg-gray-100 dark:bg-gray-900 rounded-lg flex items-center justify-center overflow-hidden mb-3">
                  <img src={item.result?.url || item.preview} alt={item.file.name} className="max-w-full max-h-full object-contain" />
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.file.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(item.file.size)} • {item.origWidth}×{item.origHeight}</p>
                {item.status === 'completed' && item.result && (
                  <p className="text-xs text-green-600 mt-1">✓ Resized to {item.result.width}×{item.result.height} • {formatFileSize(item.result.blob.size)}</p>
                )}
                {item.status === 'error' && <p className="text-xs text-red-600 mt-1">✗ {item.error}</p>}
              </div>
              <div className="w-full md:w-64 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Preset</label>
                  <select value={item.preset} onChange={e => handlePreset(item.id, e.target.value)} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                    {PRESETS.map(p => <option key={p.label} value={p.label}>{p.label}</option>)}
                  </select>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Width</label>
                    <input type="number" min={1} value={item.width} onChange={e => handleWidthChange(item.id, Number(e.target.value))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Height</label>
                    <input type="number" min={1} value={item.height} onChange={e => handleHeightChange(item.id, Number(e.target.value))} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input type="checkbox" checked={item.lockAspect} onChange={e => updateItem(item.id, { lockAspect: e.target.checked })} className="rounded" />
                  Maintain aspect ratio
                </label>
                <div className="flex gap-2">
                  <Button onClick={() => resizeOne(item.id)} disabled={item.width <= 0 || item.height <= 0 || item.status === 'resizing'} size="sm" className="flex-1">
                    {item.status === 'resizing' ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Resizing</> : 'Resize Image'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => resetDims(item.id)}><RotateCcw className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => removeFile(item.id)} className="text-red-500"><X className="h-3 w-3" /></Button>
                </div>
                {item.result && (
                  <Button variant="secondary" size="sm" className="w-full" onClick={() => downloadFile(item)}>
                    <Download className="h-3 w-3 mr-1" /> Download Resized
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}

        {items.length > 1 && (
          <div className="mt-4 flex gap-3">
            <Button onClick={resizeAll} disabled={resizing} className="flex-1">
              {resizing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Resizing...</> : 'Resize All'}
            </Button>
            {items.some(i => i.result) && (
              <Button variant="secondary" onClick={downloadAll}>
                <Download className="h-4 w-4 mr-1" /> Download All
              </Button>
            )}
          </div>
        )}
      </Card>

      {!isPro && (
        <Card padding="lg" className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-primary-800 dark:text-primary-200">Unlock Pro Features</h3>
              <p className="text-sm text-primary-700 dark:text-primary-300">100 files/batch, 100MB/file, batch presets, priority support</p>
            </div>
            <Link to="/pricing"><Button variant="secondary" size="sm"><Crown className="h-4 w-4 mr-1" />Upgrade</Button></Link>
          </div>
        </Card>
      )}
    </div>
  );
}



