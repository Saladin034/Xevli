import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Zap, Shield, Download, Image, FileText, Crown, Star, Github } from 'lucide-react';

export function LandingPage() {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    fetch('https://api.github.com/repos/Saladin034/Xevli')
      .then((r) => r.json())
      .then((d) => { if (typeof d.stargazers_count === 'number') setStars(d.stargazers_count); })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold">F</div>
            <span className="font-bold text-gray-900 dark:text-white text-xl">Xevli</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
          Convert files. <span className="text-primary-600">Simply.</span>
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-8">
          Fast, privacy-focused browser-based file converter. Convert images and PDFs locally in your browser. No uploads, no tracking.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link to="/dashboard">
            <Button size="lg">Start Converting</Button>
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          <Card padding="lg">
            <Shield className="h-10 w-10 text-primary-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Privacy First</h3>
            <p className="text-gray-600 dark:text-gray-400">All processing happens in your browser. Files never leave your device.</p>
          </Card>
          <Card padding="lg">
            <Zap className="h-10 w-10 text-primary-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Lightning Fast</h3>
            <p className="text-gray-600 dark:text-gray-400">Client-side processing means instant results with no server latency.</p>
          </Card>
          <Card padding="lg">
            <Download className="h-10 w-10 text-primary-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Batch Processing</h3>
            <p className="text-gray-600 dark:text-gray-400">Convert multiple files at once and download as ZIP.</p>
          </Card>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-8">Available Tools</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <Card padding="lg">
            <Image className="h-8 w-8 text-primary-600 mb-3" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Image Tools</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">Convert between JPG, PNG, WebP. Compress and resize images.</p>
            <Link to="/tools/image/jpg-to-png">
              <Button variant="outline" size="sm">Try Now</Button>
            </Link>
          </Card>
          <Card padding="lg">
            <FileText className="h-8 w-8 text-primary-600 mb-3" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">PDF Tools</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">Merge, extract, convert PDFs. Convert images to PDF.</p>
            <Link to="/tools/pdf/pdf-merger">
              <Button variant="outline" size="sm">Try Now</Button>
            </Link>
          </Card>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700/60 bg-gradient-to-br from-primary-600/10 via-gray-50 to-gray-100 dark:from-primary-900/30 dark:via-gray-900 dark:to-gray-900 p-8 md:p-12 text-center">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-primary-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-500/10 border border-primary-500/20 mb-4">
              <Star className="h-7 w-7 text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Like Xevli? Give us a Star!</h2>
            <p className="text-gray-600 dark:text-gray-300 max-w-xl mx-auto mb-6">
              Enjoying free file conversions? Support Xevli by starring our GitHub repository. Your support helps more people discover Xevli and keeps the project growing.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <a href="https://github.com/Saladin034/Xevli" target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="group">
                  <Github className="h-5 w-5 mr-2" />
                  Star Xevli on GitHub
                </Button>
              </a>
              {stars !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300">
                  <Star className="h-4 w-4 text-yellow-500" />
                  {stars.toLocaleString()} stars
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-6 text-center text-gray-500 dark:text-gray-400 space-y-2">
          <p>&copy; 2026 Xevli. All rights reserved.</p>
          <p>
            <a href="https://github.com/Saladin034/Xevli" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary-600 dark:text-primary-400 hover:underline">
              <Star className="h-4 w-4" />
              Star Xevli on GitHub
            </a>
          </p>
        </div>
      </footer>
      <footer className="border-t border-gray-200 dark:border-gray-700/60 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Business or donations: <a href="https://mail.google.com/mail/?view=cm&fs=1&to=bhaifurqan240@gmail.com" target="_blank" rel="noopener noreferrer" className="text-primary-600 dark:text-primary-400 hover:underline">bhaifurqan240@gmail.com</a>
      </footer>
    </div>
  );
}




