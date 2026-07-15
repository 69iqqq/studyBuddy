'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Tool, AnnotationToolbar } from './annotation-toolbar';
import { DrawingCanvas } from './drawing-canvas';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfViewerProps {
  documentId: string;
  fileUrl: string;
  zoom: number;
  currentPage: number;
  isAnnotating: boolean;
  onSetIsAnnotating: (val: boolean) => void;
  onPageChange: (page: number) => void;
  onTotalPages: (total: number) => void;
  onTextSelect: (text: string, position: { x: number; y: number }) => void;
}

export function PdfViewer({ documentId, fileUrl, zoom, currentPage, isAnnotating, onSetIsAnnotating, onPageChange, onTotalPages, onTextSelect }: PdfViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>('highlighter');
  const [annotationColor, setAnnotationColor] = useState<string>('var(--color-sage)');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    onTotalPages(numPages);
    setLoading(false);
    setError(null);
  }, [onTotalPages]);

  const onDocumentLoadError = useCallback((err: Error) => {
    console.error('PDF load error:', err);
    setError('Could not load the PDF. The file may be restricted.');
    setLoading(false);
  }, []);

  // Scroll to current page when it changes via header controls
  useEffect(() => {
    const pageEl = pageRefs.current.get(currentPage);
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentPage]);

  // Track visible page on scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container || numPages === 0) return;

    const handleScroll = () => {
      const containerRect = container.getBoundingClientRect();
      let bestPage = 1;
      let bestVisibility = 0;

      pageRefs.current.forEach((el, pageNum) => {
        const rect = el.getBoundingClientRect();
        const visibleTop = Math.max(rect.top, containerRect.top);
        const visibleBottom = Math.min(rect.bottom, containerRect.bottom);
        const visibility = Math.max(0, visibleBottom - visibleTop);

        if (visibility > bestVisibility) {
          bestVisibility = visibility;
          bestPage = pageNum;
        }
      });

      onPageChange(bestPage);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [numPages, onPageChange]);

  // Handle text selection
  useEffect(() => {
    const handleMouseUp = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const text = selection.toString().trim();
      if (!text || text.length < 3) return;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      onTextSelect(text, {
        x: rect.left + rect.width / 2,
        y: rect.top - 8,
      });
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, [onTextSelect]);

  if (error) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="p-4 bg-[var(--color-soft-peach-light)] rounded-xl mb-4 inline-block">
            <span className="text-2xl">📄</span>
          </div>
          <h3 className="text-lg font-bold text-[var(--color-ink)] mb-2">Unable to display PDF</h3>
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">{error}</p>
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-4 py-2 bg-[var(--color-sage-light)] text-[var(--color-ink)] text-sm font-bold rounded-lg notebook-border hover-lift transition-all"
          >
            Open in new tab →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full overflow-auto bg-[var(--color-ivory)] p-6">
      {loading && (
        <div className="flex h-full items-center justify-center">
          <div className="flex flex-col items-center animate-fade-in">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-sage)] border-t-transparent mb-3" />
            <p className="text-sm text-[var(--color-ink-muted)] font-medium">Loading your notebook...</p>
          </div>
        </div>
      )}

      {isAnnotating && (
        <AnnotationToolbar
          activeTool={activeTool}
          onToolSelect={(tool) => {
            setActiveTool(tool);
            if (tool === null) {
              onSetIsAnnotating(false);
            }
          }}
          color={annotationColor}
          onColorSelect={setAnnotationColor}
        />
      )}

      <Document
        file={fileUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        onLoadError={onDocumentLoadError}
        loading={null}
        className="flex flex-col items-center space-y-6"
      >
        {numPages > 0 && Array.from(new Array(numPages), (_, index) => {
          const pageNum = index + 1;
          return (
            <div
              key={`page_${pageNum}`}
              ref={(el) => { if (el) pageRefs.current.set(pageNum, el); }}
              className="pdf-page-container"
            >
              <div className="pdf-page">
                <Page
                  pageNumber={pageNum}
                  scale={zoom}
                  renderTextLayer={true}
                  renderAnnotationLayer={true}
                  loading={
                    <div className="flex items-center justify-center h-[600px] w-[500px]">
                      <div className="animate-soft-pulse text-[var(--color-ink-muted)] text-sm">
                        Page {pageNum}...
                      </div>
                    </div>
                  }
                />
                
                <DrawingCanvas
                  documentId={documentId}
                  pageNum={pageNum}
                  zoom={zoom}
                  tool={isAnnotating ? activeTool : null}
                  color={annotationColor}
                />
              </div>
              <div className="text-center mt-2">
                <span className="text-[10px] font-bold text-[var(--color-ink-muted)] tracking-wider uppercase">
                  Page {pageNum}
                </span>
              </div>
            </div>
          );
        })}
      </Document>
    </div>
  );
}
