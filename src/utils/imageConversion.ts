export type ImageFormat = 'jpg' | 'jpeg' | 'png' | 'webp';
export type OutputFormat = 'png' | 'jpeg' | 'webp';

export interface ConversionOptions {
  outputFormat: OutputFormat;
  quality?: number;
  width?: number;
  height?: number;
  maintainAspectRatio?: boolean;
}

export interface ConversionResult {
  blob: Blob;
  url: string;
  originalSize: number;
  convertedSize: number;
  format: OutputFormat;
  width: number;
  height: number;
}

export interface FileConversionItem {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'converting' | 'completed' | 'error';
  progress: number;
  result?: ConversionResult;
  error?: string;
  options: ConversionOptions;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function revokeObjectUrls(items: FileConversionItem[]): void {
  items.forEach(item => {
    if (item.preview) URL.revokeObjectURL(item.preview);
    if (item.result?.url) URL.revokeObjectURL(item.result.url);
  });
}

export function generateOutputFileName(originalName: string, extension: string): string {
  const baseName = originalName.replace(/\.[^/.]+$/, '');
  return `${baseName}.${extension}`;
}