import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Image, FileText, DollarSign, ChevronDown, ChevronRight, Layers, Scissors, FileImage, Zap, Maximize2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const imageSubTools = [
  { label: 'JPG to PNG', href: '/tools/image/jpg-to-png', icon: 'Image' },
  { label: 'PNG to JPG', href: '/tools/image/png-to-jpg', icon: 'Image' },
  { label: 'PNG to WebP', href: '/tools/image/png-to-webp', icon: 'Image' },
  { label: 'WebP to PNG', href: '/tools/image/webp-to-png', icon: 'Image' },
  { label: 'JPG to WebP', href: '/tools/image/jpg-to-webp', icon: 'Image' },
  { label: 'WebP to JPG', href: '/tools/image/webp-to-jpg', icon: 'Image' },
  { label: 'Compress', href: '/tools/image/compress', icon: 'Zap' },
  { label: 'Resize', href: '/tools/image/resize', icon: 'Maximize2' },
];

const pdfSubTools = [
  { label: 'Images to PDF', href: '/tools/pdf/images-to-pdf', icon: 'FileImage' },
  { label: 'PDF Merger', href: '/tools/pdf/pdf-merger', icon: 'Layers' },
  { label: 'PDF Extractor', href: '/tools/pdf/pdf-extractor', icon: 'Scissors' },
  { label: 'PDF to Images', href: '/tools/pdf/pdf-to-images', icon: 'FileImage' },
];

const iconMap: Record<string, any> = { Image, FileText, DollarSign, Home, Layers, Scissors, FileImage, Zap, Maximize2 };

export function Sidebar() {
  const location = useLocation();
  const [imageOpen, setImageOpen] = useState(true);
  const [pdfOpen, setPdfOpen] = useState(true);

  const isImageActive = location.pathname.startsWith('/tools/image');
  const isPdfActive = location.pathname.startsWith('/tools/pdf');

  return (
    <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">F</div>
          <span className="font-bold text-gray-900 dark:text-white">Xevli</span>
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <Link to="/dashboard" className={cn('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium', location.pathname === '/dashboard' ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800')}>
          <Home className="h-5 w-5" />
          Dashboard
        </Link>
        
        <div>
          <button onClick={() => setImageOpen(!imageOpen)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium', isImageActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800')}>
            <Image className="h-5 w-5" />
            Image Tools
            {imageOpen ? <ChevronDown className="h-4 w-4 ml-auto" /> : <ChevronRight className="h-4 w-4 ml-auto" />}
          </button>
          {imageOpen && (
            <div className="mt-1 ml-8 space-y-0.5">
              {imageSubTools.map((tool) => {
                const Icon = iconMap[tool.icon];
                const isActive = location.pathname === tool.href;
                return (
                  <Link key={tool.href} to={tool.href} className={cn('flex items-center gap-2 px-2 py-2 rounded-lg text-xs font-medium', isActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800')}>
                    <Icon className="h-4 w-4" />
                    {tool.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <button onClick={() => setPdfOpen(!pdfOpen)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium', isPdfActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800')}>
            <FileText className="h-5 w-5" />
            PDF Tools
            {pdfOpen ? <ChevronDown className="h-4 w-4 ml-auto" /> : <ChevronRight className="h-4 w-4 ml-auto" />}
          </button>
          {pdfOpen && (
            <div className="mt-1 ml-8 space-y-0.5">
              {pdfSubTools.map((tool) => {
                const Icon = iconMap[tool.icon];
                const isActive = location.pathname === tool.href;
                return (
                  <Link key={tool.href} to={tool.href} className={cn('flex items-center gap-2 px-2 py-2 rounded-lg text-xs font-medium', isActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800')}>
                    <Icon className="h-4 w-4" />
                    {tool.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

      </nav>
    </aside>
  );
}
