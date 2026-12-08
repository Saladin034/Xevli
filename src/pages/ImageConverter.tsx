import { useCallback, useState, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DropZone } from '../components/converter/DropZone';
import { ArrowLeft, Crown, Lock, Download, Loader2, X } from 'lucide-react';
import { useLicense, useIsPro } from '../context/LicenseContext';
import { checkUsage } from '../utils/usageTracking';
import { getMaxFilesPerBatch, getFileSizeLimitError } from '../features/license';

const TOOL_CONFIG: Record<string, { name: string; description: string; fromFormats: string[]; toFormat: string; ext: string }> = {
  'jpg-to-png': { name: 'JPG to PNG', description: 'Convert JPG images to PNG format', fromFormats: ['image/jpeg', 'image/jpg'], toFormat: 'png', ext: 'png' },
  'png-to-jpg': { name: 'PNG to JPG', description: 'Convert PNG images to JPG format', fromFormats: ['image/png'], toFormat: 'jpeg', ext: 'jpg' },
  'png-to-webp': { name: 'PNG to WebP', description: 'Convert PNG images to WebP format', fromFormats: ['image/png'], toFormat: 'webp', ext: 'webp' },
  'webp-to-png': { name: 'WebP to PNG', description: 'Convert WebP images to PNG format', fromFormats: ['image/webp'], toFormat: 'png', ext: 'png' },
  'jpg-to-webp': { name: 'JPG to WebP', description: 'Convert JPG images to WebP format', fromFormats: ['image/jpeg', 'image/jpg'], toFormat: 'webp', ext: 'webp' },
  'webp-to-jpg': { name: 'WebP to JPG', description: 'Convert WebP images to JPG format', fromFormats: ['image/webp'], toFormat: 'jpeg', ext: 'jpg' },
};

interface ImageItem {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'converting' | 'completed' | 'error';
  progress: number;
  result?: { blob: Blob; url: string; width: number; height: number };
  error?: string;
  width?: number;
  height?: number;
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

async function convertImage(file: File, toFormat: string, quality: number = 0.9): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Canvas not supported')); return; }
      // White background for JPG conversion (handle transparency)
      if (toFormat === 'jpeg' || toFormat === 'jpg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url);
        if (!blob) { reject(new Error('Conversion failed')); return; }
        const resultUrl = URL.createObjectURL(blob);
        resolve({ blob, url: resultUrl, width: canvas.width, height: canvas.height });
      }, toFormat === 'jpg' ? 'image/jpeg' : `image/${toFormat}`, quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function ImageConverter() {
  const { toolId } = useParams<{ toolId: string }>();
  const config = toolId ? TOOL_CONFIG[toolId] : null;
  const { license } = useLicense();
  const isPro = useIsPro();
  const [items, setItems] = useState<ImageItem[]>([]);
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const [converting, setConverting] = useState(false);
  const itemsRef = useRef<ImageItem[]>([]);

  useEffect(() => { itemsRef.current = items; }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach(item => {
        if (item.preview) URL.revokeObjectURL(item.preview);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
      });
    };
  }, []);

  const addFiles = useCallback(async (newFiles: File[]) => {
    const maxFiles = getMaxFilesPerBatch();
    const currentCount = items.length;
    const errors: Record<string, string> = {};
    const validFiles: File[] = [];

    for (const file of newFiles) {
      if (validFiles.length + currentCount >= maxFiles) {
        errors[file.name] = `Batch limit reached (${maxFiles} files max for ${license.tier} tier)`;
        continue;
      }
      const sizeError = getFileSizeLimitError();
      if (sizeError) { errors[file.name] = sizeError; continue; }
      // Validate format
      const isSupported = config?.fromFormats.includes(file.type) || file.type.startsWith('image/');
      if (!isSupported) { errors[file.name] = `Unsupported format: ${file.type || 'unknown'}`; continue; }
      validFiles.push(file);
    }

    if (Object.keys(errors).length > 0) setFileErrors(prev => ({ ...prev, ...errors }));

    const newItems: ImageItem[] = [];
    for (const file of validFiles) {
      let dims = { width: 0, height: 0 };
      try { dims = await getImageDimensions(file); } catch { /* ignore */ }
      newItems.push({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        preview: URL.createObjectURL(file),
        status: 'pending',
        progress: 0,
        width: dims.width,
        height: dims.height,
      });
    }
    setItems((prev: ImageItem[]) => [...prev, ...newItems]);
  }, [config, items.length, license]);

  const removeFile = useCallback((id: string) => {
    setItems((prev: ImageItem[]) => {
      const item = prev.find(i => i.id === id);
      if (item) {
        if (item.preview) URL.revokeObjectURL(item.preview);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
      }
      return prev.filter(i => i.id !== id);
    });
  }, []);

  const convertAll = useCallback(async () => {
    if (converting || items.length === 0) return;
    if (!isPro) {
      const usage = await checkUsage();
      if (!usage.allowed) {
        /* no usage limit */
        return;
      }
    }
    setConverting(true);
    const quality = 0.9;

    for (const item of items) {
      if (item.status === 'completed') continue;
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'converting', progress: 50 } : i));
      try {
        const result = await convertImage(item.file, config?.toFormat || 'png', quality);
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'completed', progress: 100, result } : i));
      } catch (err: any) {
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', progress: 0, error: err?.message || 'Conversion failed' } : i));
      }
    }
    setConverting(false);
  }, [items, converting, config]);

  const downloadFile = useCallback((item: ImageItem) => {
    if (!item.result) return;
    const a = document.createElement('a');
    a.href = item.result.url;
    const ext = config?.ext || 'png';
    const baseName = item.file.name.replace(/\.[^/.]+$/, '');
    a.download = `${baseName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [config]);

  const downloadAll = useCallback(() => {
    items.filter(i => i.result).forEach(item => downloadFile(item));
  }, [items, downloadFile]);

  if (!config) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Tool not found</h2>
        <Link to="/tools/image" className="text-primary-600 hover:underline">Back to Image Tools</Link>
      </div>
    );
  }

  const maxFiles = getMaxFilesPerBatch();
  const hasCompleted = items.some(i => i.status === 'completed');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/tools/image" className="text-gray-600 dark:text-gray-400 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{config.name}</h1>
          <p className="text-gray-500 dark:text-gray-400">{config.description}</p>
        </div>
        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${isPro ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}>
          {isPro ? <Crown className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {isPro ? 'Pro' : 'Free'}
        </span>
      </div>

      {Object.keys(fileErrors).length > 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            {Object.entries(fileErrors).map(([fileName, error]) => (
              <li key={fileName} className="flex items-center gap-2">
                <span className="truncate">{fileName}: {error}</span>
              </li>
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
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {items.map((item) => (
              <div key={item.id} className="relative bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="aspect-square bg-gray-100 dark:bg-gray-900 flex items-center justify-center overflow-hidden">
                  <img src={item.preview} alt={item.file.name} className="max-w-full max-h-full object-contain" />
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{item.file.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(item.file.size)}{item.width ? ` • ${item.width}×${item.height}` : ''}</p>
                  {item.status === 'converting' && <p className="text-xs text-primary-600 mt-1">Converting...</p>}
                  {item.status === 'completed' && <p className="text-xs text-green-600 mt-1">✓ Converted</p>}
                  {item.status === 'error' && <p className="text-xs text-red-600 mt-1">✗ {item.error}</p>}
                </div>
                <button onClick={() => removeFile(item.id)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600">
                  <X className="h-3 w-3" />
                </button>
                {item.result && (
                  <div className="px-2 pb-2">
                    <Button variant="secondary" size="sm" className="w-full" onClick={() => downloadFile(item)}>
                      <Download className="h-3 w-3 mr-1" /> Download
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className="mt-4 flex gap-3">
            <Button onClick={convertAll} disabled={converting || items.length === 0} className="flex-1">
              {converting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Converting...</> : 'Convert'}
            </Button>
            {hasCompleted && items.filter(i => i.result).length > 1 && (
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
              <p className="text-sm text-primary-700 dark:text-primary-300">100 files/batch, 100MB/file, advanced controls, priority support</p>
            </div>
            <Link to="/pricing">
              <Button variant="secondary" size="sm"><Crown className="h-4 w-4 mr-1" />Upgrade</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}




