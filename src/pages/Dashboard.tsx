import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  Image, FileText, Zap, Shield, Download, Maximize2, Layers, Scissors,
  FileImage, Sparkles, ArrowRight, CheckCircle2,
} from 'lucide-react';

const imageTools = [
  { name: 'JPG to PNG', desc: 'Convert JPG images to PNG format', href: '/tools/image/jpg-to-png', icon: Image },
  { name: 'PNG to JPG', desc: 'Convert PNG images to JPG format', href: '/tools/image/png-to-jpg', icon: Image },
  { name: 'PNG to WebP', desc: 'Convert PNG images to WebP', href: '/tools/image/png-to-webp', icon: Image },
  { name: 'WebP to PNG', desc: 'Convert WebP images to PNG', href: '/tools/image/webp-to-png', icon: Image },
  { name: 'JPG to WebP', desc: 'Convert JPG images to WebP', href: '/tools/image/jpg-to-webp', icon: Image },
  { name: 'WebP to JPG', desc: 'Convert WebP images to JPG', href: '/tools/image/webp-to-jpg', icon: Image },
  { name: 'Image Compressor', desc: 'Reduce image file size', href: '/tools/image/compress', icon: Zap },
  { name: 'Image Resizer', desc: 'Resize images to any dimension', href: '/tools/image/resize', icon: Maximize2 },
];

const pdfTools = [
  { name: 'Images to PDF', desc: 'Combine images into a single PDF', href: '/tools/pdf/images-to-pdf', icon: FileImage },
  { name: 'PDF Merger', desc: 'Merge multiple PDFs into one', href: '/tools/pdf/pdf-merger', icon: Layers },
  { name: 'PDF Extractor', desc: 'Extract pages from a PDF', href: '/tools/pdf/pdf-extractor', icon: Scissors },
  { name: 'PDF to Images', desc: 'Convert PDF pages to images', href: '/tools/pdf/pdf-to-images', icon: FileImage },
];

const quickAccess = [
  { name: 'Image Compressor', desc: 'Reduce image file size instantly', href: '/tools/image/compress', icon: Zap },
  { name: 'Image Resizer', desc: 'Resize images to any dimension', href: '/tools/image/resize', icon: Maximize2 },
  { name: 'Images to PDF', desc: 'Combine images into a single PDF', href: '/tools/pdf/images-to-pdf', icon: FileImage },
  { name: 'PDF Merger', desc: 'Merge multiple PDFs into one', href: '/tools/pdf/pdf-merger', icon: Layers },
];

const stats = [
  { label: 'Image Tools', value: '8 Available', icon: Image },
  { label: 'PDF Tools', value: '4 Available', icon: FileText },
  { label: 'Platform', value: 'Free Forever', icon: Shield },
  { label: 'Access', value: 'Unlimited', icon: Sparkles },
];

export function Dashboard() {
  return (
    <div className="relative space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-gradient-to-br from-primary-600/10 via-gray-50 to-gray-100 dark:from-primary-900/30 dark:via-gray-900 dark:to-gray-900 p-8 md:p-12">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-primary-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-primary-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-600 dark:text-primary-400 text-sm font-medium mb-4">
            <CheckCircle2 className="h-4 w-4" />
            100% Free Forever
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-3 tracking-tight">
            Welcome to Xevli
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
            Everything you need to convert and manage your files.
          </p>
          <Link to="/tools/image">
            <Button size="lg" className="group">
              Explore Tools
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} padding="md" className="group hover:border-primary-500/40 transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-primary-600/5 border border-primary-500/20">
                  <Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">{s.label}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{s.value}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </section>

      {/* Quick Access */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Quick Access</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickAccess.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.href} to={t.href} className="group">
                <Card padding="lg" className="h-full hover:border-primary-500/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary-500/10">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary-500/10 border border-primary-500/20 group-hover:bg-primary-500/20 transition-colors">
                      <Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{t.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t.desc}</p>
                    </div>
                    <div className="flex items-center text-primary-600 dark:text-primary-400 text-sm font-medium mt-auto">
                      Open Tool <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Image Tools */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Image Tools</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {imageTools.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.href} to={t.href} className="group">
                <Card padding="md" className="h-full hover:border-primary-500/40 transition-all duration-300 hover:-translate-y-1">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary-500/10 border border-primary-500/20 flex-shrink-0">
                      <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-gray-900 dark:text-white text-sm">{t.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.desc}</p>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* PDF Tools */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">PDF Tools</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pdfTools.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.href} to={t.href} className="group">
                <Card padding="md" className="h-full hover:border-primary-500/40 transition-all duration-300 hover:-translate-y-1">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary-500/10 border border-primary-500/20 flex-shrink-0">
                      <Icon className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-gray-900 dark:text-white text-sm">{t.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.desc}</p>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-8 border-t border-gray-200 dark:border-gray-700/60 text-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          <span className="font-semibold text-gray-700 dark:text-gray-200">Xevli</span> — Convert files. Simply.
        </p>
      </footer>
    </div>
  );
}
