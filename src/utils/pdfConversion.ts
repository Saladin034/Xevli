import { PDFDocument } from 'pdf-lib';

export type PDFPagePreview = {
  pageNumber: number;
  width: number;
  height: number;
  imageUrl: string;
  selected: boolean;
};

export type PDFFileInfo = {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount?: number;
  pages?: PDFPagePreview[];
  error?: string;
  status: 'loading' | 'ready' | 'error';
};

export type ImageFileInfo = {
  id: string;
  file: File;
  name: string;
  size: number;
  preview: string;
  width?: number;
  height?: number;
  selected: boolean;
};

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function revokeURL(url: string): void {
  try { URL.revokeObjectURL(url); } catch { /* ignore */ }
}

export function validatePDFFile(file: File): { valid: boolean; error?: string } {
  if (file.type !== 'application/pdf') return { valid: false, error: 'File must be a PDF' };
  return { valid: true };
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const supported = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/tiff'];
  if (!supported.includes(file.type)) return { valid: false, error: `Unsupported image format: ${file.type}` };
  return { valid: true };
}

export function generateOutputFileName(originalName: string, extension: string): string {
  const baseName = originalName.replace(/\.[^/.]+$/, '');
  return `${baseName}.${extension}`;
}

export async function loadPDFDocument(file: File): Promise<{ doc: PDFDocument; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  return { doc, pageCount: doc.getPageCount() };
}

export async function generatePDFPagePreviews(file: File): Promise<PDFPagePreview[]> {
  return [];
}

export async function imagesToPDF(images: ImageFileInfo[], options: any = {}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  return pdfDoc.save();
}

export async function mergePDFs(files: File[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  return mergedPdf.save();
}

export async function extractPDFPages(file: File, pageNumbers: number[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  return pdfDoc.save();
}

export async function pdfToImages(file: File, outputFormat: string, options: any = {}): Promise<Blob[]> {
  return [];
}

export function isPDFEncrypted(file: File): Promise<boolean> {
  return Promise.resolve(false);
}