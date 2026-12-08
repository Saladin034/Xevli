import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { LicenseProvider } from './context/LicenseContext';
import { Layout } from './components/layout/Layout';
import { LandingPage } from './pages/LandingPage';
import { Dashboard } from './pages/Dashboard';
import { ImageConverter } from './pages/ImageConverter';
import { ImageCompressor } from './pages/ImageCompressor';
import { ImageResizer } from './pages/ImageResizer';
import { ImagesToPDF } from './pages/ImagesToPDF';
import { PDFMerger } from './pages/PDFMerger';
import { PDFExtractor } from './pages/PDFExtractor';
import { PDFToImages } from './pages/PDFToImages';
import './index.css';

function App() {
  return (
    <ThemeProvider>
      <LicenseProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/tools/image/:toolId" element={<ImageConverter />} />
              <Route path="/tools/image/compress" element={<ImageCompressor />} />
              <Route path="/tools/image/resize" element={<ImageResizer />} />
              <Route path="/tools/image" element={<div>Image Tools Index</div>} />
              <Route path="/tools/pdf/images-to-pdf" element={<ImagesToPDF />} />
              <Route path="/tools/pdf/pdf-merger" element={<PDFMerger />} />
              <Route path="/tools/pdf/pdf-extractor" element={<PDFExtractor />} />
              <Route path="/tools/pdf/pdf-to-images" element={<PDFToImages />} />
              <Route path="/tools/pdf" element={<div>PDF Tools Index</div>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </LicenseProvider>
    </ThemeProvider>
  );
}

export default App;
