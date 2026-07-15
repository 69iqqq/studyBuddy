'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowLeft, BookOpen, PanelRightOpen, PanelRightClose, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, PenTool } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const PdfViewer = dynamic(() => import('./_components/pdf-viewer').then(mod => mod.PdfViewer), { 
  ssr: false, 
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[var(--color-ivory)]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-sage)] border-t-transparent" />
    </div>
  )
});
import { AiCompanion } from './_components/ai-companion';
import { SelectionToolbar } from './_components/selection-toolbar';

interface DocumentData {
  id: string;
  title: string;
  fileUrl: string;
  fileType: string;
  status: string;
}

export default function StudyPage() {
  const { documentId } = useParams() as { documentId: string };
  const { getToken, isLoaded } = useAuth();
  const router = useRouter();

  const [document, setDocument] = useState<DocumentData | null>(null);
  const [showAiPanel, setShowAiPanel] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [selectedText, setSelectedText] = useState('');
  const [selectionPosition, setSelectionPosition] = useState<{ x: number; y: number } | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [isAnnotating, setIsAnnotating] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch document
  useEffect(() => {
    if (!isLoaded) return;

    const fetchDoc = async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await axios.get('http://localhost:4000/api/documents', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const doc = res.data.find((d: DocumentData) => d.id === documentId);
        if (doc) setDocument(doc);
      } catch (error) {
        console.error('Error fetching document', error);
      }
    };

    fetchDoc();
  }, [isLoaded, documentId]);

  // Find or create a chat for this document
  useEffect(() => {
    if (!isLoaded || !document) return;

    const findOrCreateChat = async () => {
      try {
        const token = await getToken();
        if (!token) return;

        // Try to find existing chat for this document
        const chatsRes = await axios.get('http://localhost:4000/api/chats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const existing = chatsRes.data.find((c: any) => c.documentId === documentId);

        if (existing) {
          setChatId(existing.id);
        } else {
          // Create one
          const newChat = await axios.post('http://localhost:4000/api/chats',
            { documentId, title: `Study: ${document.title}` },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setChatId(newChat.data.id);
        }
      } catch (error) {
        console.error('Error finding/creating chat', error);
      }
    };

    findOrCreateChat();
  }, [isLoaded, document]);

  // Handle text selection from PDF
  const handleTextSelect = useCallback((text: string, position: { x: number; y: number }) => {
    setSelectedText(text);
    setSelectionPosition(position);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedText('');
    setSelectionPosition(null);
  }, []);

  const handleAskAi = useCallback((text: string, action: string) => {
    setShowAiPanel(true);
    setSelectedText('');
    setSelectionPosition(null);
    // The AI companion will receive the prompt via the ref/state
  }, []);

  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);

  const handleToolbarAction = useCallback((text: string, action: string) => {
    setShowAiPanel(true);
    setSelectedText('');
    setSelectionPosition(null);

    const prompts: Record<string, string> = {
      'ask': `Explain this from my study material:\n\n"${text}"`,
      'explain': `Explain this concept in simple terms:\n\n"${text}"`,
      'simplify': `Simplify this for a beginner:\n\n"${text}"`,
      'summarize': `Summarize this passage:\n\n"${text}"`,
      'flashcard': `Create 3 flashcards from this text:\n\n"${text}"`,
    };

    setPendingAiPrompt(prompts[action] || `About this text: "${text}"`);
  }, []);

  if (!document) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-cream)]">
        <div className="flex flex-col items-center animate-fade-in">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-sage)] border-t-transparent mb-4" />
          <p className="text-[var(--color-ink-muted)] font-medium text-sm">Opening your notebook...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-[var(--color-cream)] overflow-hidden">
      {/* ── Top Bar ── */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--color-light-beige)] bg-[var(--color-cream)] px-4 z-20">
        <div className="flex items-center space-x-3">
          <Link
            href="/dashboard"
            className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="h-4 w-px bg-[var(--color-light-beige)]" />
          <h1 className="text-sm font-bold text-[var(--color-ink)] truncate max-w-[300px]" title={document.title}>
            {document.title.replace(/\.[^/.]+$/, '')}
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          {/* Zoom controls */}
          <div className="flex items-center space-x-1 bg-[var(--color-ivory)] rounded-lg px-2 py-1 notebook-border">
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.15))}
              className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="text-xs font-bold text-[var(--color-ink-muted)] w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(z => Math.min(2.5, z + 0.15))}
              className="p-0.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Page indicator */}
          {totalPages > 0 && (
            <div className="flex items-center space-x-1.5 text-xs font-bold text-[var(--color-ink-muted)]">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="p-0.5 hover:text-[var(--color-ink)] transition-colors">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span>{currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="p-0.5 hover:text-[var(--color-ink)] transition-colors">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="h-4 w-px bg-[var(--color-light-beige)]" />

          {/* Toggle Annotate Mode */}
          <button
            onClick={() => setIsAnnotating(!isAnnotating)}
            className={`p-1.5 rounded-lg transition-all ${
              isAnnotating
                ? 'bg-[var(--color-sage-light)] text-[var(--color-ink)]'
                : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory)]'
            }`}
            title={isAnnotating ? 'Close Annotation Tools' : 'Open Annotation Tools'}
          >
            <PenTool className="h-4 w-4" />
          </button>

          {/* Toggle AI panel */}
          <button
            onClick={() => setShowAiPanel(!showAiPanel)}
            className={`p-1.5 rounded-lg transition-all ${
              showAiPanel
                ? 'bg-[var(--color-sage-light)] text-[var(--color-ink)]'
                : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-ivory)]'
            }`}
            title={showAiPanel ? 'Hide AI Assistant' : 'Show AI Assistant'}
          >
            {showAiPanel ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>

          <UserButton />
        </div>
      </header>

      {/* ── Main Content ── */}
      <div className="flex flex-1 overflow-hidden relative" ref={containerRef}>
        {/* PDF Viewer */}
        <div className={`flex-1 overflow-auto transition-all duration-300 ${showAiPanel ? '' : ''}`}>
          <PdfViewer
            documentId={document.id}
            fileUrl={document.fileUrl}
            zoom={zoom}
            currentPage={currentPage}
            isAnnotating={isAnnotating}
            onSetIsAnnotating={setIsAnnotating}
            onPageChange={setCurrentPage}
            onTotalPages={setTotalPages}
            onTextSelect={handleTextSelect}
          />
        </div>

        {/* Selection Toolbar */}
        {selectedText && selectionPosition && (
          <SelectionToolbar
            position={selectionPosition}
            selectedText={selectedText}
            onAction={handleToolbarAction}
            onClose={handleClearSelection}
          />
        )}

        {/* AI Companion Panel */}
        {showAiPanel && chatId && (
          <>
            <div className="resize-handle" />
            <div className="w-[380px] shrink-0 border-l border-[var(--color-light-beige)] animate-slide-in-right">
              <AiCompanion
                chatId={chatId}
                documentTitle={document.title}
                pendingPrompt={pendingAiPrompt}
                onPromptConsumed={() => setPendingAiPrompt(null)}
              />
            </div>
          </>
        )}
      </div>

      {/* ── Bottom Bar ── */}
      {totalPages > 0 && (
        <div className="h-1.5 bg-[var(--color-ivory)]">
          <div
            className="h-full bg-[var(--color-sage)] transition-all duration-300 rounded-r"
            style={{ width: `${(currentPage / totalPages) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
