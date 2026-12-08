import { useCallback, useRef, useState } from 'react';
import type { DragEvent, ChangeEvent } from 'react';
import { cn } from '../../utils/cn';
import { Upload, X } from 'lucide-react';
import { Button } from '../ui/Button';

interface DropZoneProps {
  files: any[];
  onFilesAdd: (files: File[]) => void;
  onFileRemove: (id: string) => void;
  onFileRetry: (id: string) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
  disabled?: boolean;
}

export function DropZone({ files, onFilesAdd, onFileRemove, onFileRetry, maxFiles = 20, acceptedTypes, disabled = false }: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    if (disabled) return;
    const droppedFiles = Array.from(e.dataTransfer.files);
    onFilesAdd(droppedFiles);
  }, [disabled, onFilesAdd]);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragActive(true);
  }, [disabled]);

  const handleDragLeave = useCallback(() => {
    setIsDragActive(false);
  }, []);

  const handleFileSelect = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onFilesAdd(Array.from(e.target.files));
      e.target.value = '';
    }
  }, [onFilesAdd]);

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
          isDragActive ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-primary-400',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} disabled={disabled} />
        <Upload className="h-10 w-10 mx-auto text-gray-400 mb-3" />
        <p className="text-gray-600 dark:text-gray-400 font-medium">Drag & drop files here, or click to browse</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Max {maxFiles} files</p>
      </div>

      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          {files.map((item: any) => (
            <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.file?.name || item.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{item.file?.size ? (item.file.size / 1024 / 1024).toFixed(2) + ' MB' : ''}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onFileRemove(item.id)} className="text-red-500">
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}