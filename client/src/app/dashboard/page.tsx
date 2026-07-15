'use client';

import { useEffect, useState } from 'react';
import { UploadModal } from './_components/upload-modal';
import { useAuth, UserButton } from '@clerk/nextjs';
import axios from 'axios';
import { FileText, Plus, BookOpen, PenTool, BrainCircuit, Layers, Trash2, Search, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Document {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  fileType: string;
}

export default function DashboardPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { getToken, isLoaded } = useAuth();
  const router = useRouter();

  const fetchDocuments = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await axios.get('http://localhost:4000/api/documents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocuments(res.data);
    } catch (error) {
      console.error('Error fetching documents', error);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      fetchDocuments();
    }
  }, [isLoaded]);

  const deleteDocument = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!window.confirm('Delete this note and all its flashcards, quizzes, and data?')) return;
    try {
      const token = await getToken();
      if (!token) return;
      await axios.delete(`http://localhost:4000/api/documents/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
    }
  };

  const filteredDocs = documents.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const accentColors = [
    { bg: 'bg-[var(--color-sage-light)]', border: 'border-[var(--color-sage)]' },
    { bg: 'bg-[var(--color-dusty-blue-light)]', border: 'border-[var(--color-dusty-blue)]' },
    { bg: 'bg-[var(--color-lavender-light)]', border: 'border-[var(--color-lavender)]' },
    { bg: 'bg-[var(--color-soft-peach-light)]', border: 'border-[var(--color-soft-peach)]' },
    { bg: 'bg-[var(--color-warm-yellow-light)]', border: 'border-[var(--color-warm-yellow)]' },
  ];

  return (
    <div className="min-h-screen relative">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[var(--color-cream)]/90 backdrop-blur-md border-b border-[var(--color-light-beige)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[var(--color-warm-yellow-light)] rounded-lg notebook-border rotate-[-2deg]">
              <BookOpen className="h-5 w-5 text-[var(--color-ink)]" strokeWidth={1.5} />
            </div>
            <h1 className="text-2xl font-handwriting font-bold text-[var(--color-ink)]">Study Journal</h1>
          </div>

          <nav className="hidden md:flex items-center space-x-1">
            {[
              { href: '/dashboard', label: 'Library', active: true },
              { href: '/chat', label: 'Notes & Chat', active: false },
              { href: '/analytics', label: 'Progress', active: false },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  item.active
                    ? 'bg-[var(--color-ivory)] text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-ivory)]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <UserButton />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        {/* Title row */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="animate-fade-in-up">
            <h2 className="text-4xl font-handwriting font-bold text-[var(--color-ink)]">My Study Materials</h2>
            <p className="mt-1 text-[var(--color-ink-muted)] font-medium">
              {documents.length} {documents.length === 1 ? 'notebook' : 'notebooks'} in your library
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center space-x-2 bg-[var(--color-sage-light)] text-[var(--color-ink)] font-bold px-5 py-2.5 rounded-xl notebook-border hover-lift paper-shadow transition-all animate-fade-in-up"
            style={{ animationDelay: '100ms' }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Notes</span>
          </button>
        </div>

        {/* Search */}
        {documents.length > 0 && (
          <div className="mb-8 animate-fade-in-up" style={{ animationDelay: '150ms' }}>
            <div className="relative max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your notebooks..."
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--color-ivory)] text-[var(--color-ink)] text-sm font-medium rounded-xl notebook-border placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-sage)] transition-colors"
              />
            </div>
          </div>
        )}

        {/* Document grid */}
        {filteredDocs.length === 0 ? (
          <div className="flex h-72 flex-col items-center justify-center bg-[var(--color-ivory)] rounded-2xl notebook-border p-8 animate-fade-in-up">
            <BookOpen className="mb-4 h-14 w-14 text-[var(--color-ink-muted)]" strokeWidth={1.2} />
            <h3 className="text-2xl font-handwriting font-bold text-[var(--color-ink)]">
              {searchQuery ? 'No notebooks match your search' : 'Your notebook is empty'}
            </h3>
            <p className="text-[var(--color-ink-muted)] mt-2 text-sm">
              {searchQuery ? 'Try a different search term.' : 'Upload a PDF or document to start filling the pages.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 stagger-children">
            {filteredDocs.map((doc, index) => {
              const accent = accentColors[index % accentColors.length];
              return (
                <div
                  key={doc.id}
                  onClick={() => router.push(`/study/${doc.id}`)}
                  className={`group relative p-5 bg-[var(--color-warm-white)] rounded-2xl notebook-border paper-shadow hover-lift cursor-pointer flex flex-col justify-between h-56 overflow-hidden transition-all`}
                >
                  {/* Top color accent bar */}
                  <div className={`absolute top-0 left-0 right-0 h-1 ${accent.bg} rounded-t-2xl`} />

                  {/* Delete button */}
                  <button
                    onClick={(e) => deleteDocument(doc.id, e)}
                    className="absolute top-3 right-3 p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-muted-coral)] rounded-lg hover:bg-[var(--color-soft-peach-light)] transition-all opacity-0 group-hover:opacity-100 z-10"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div>
                    {/* Status chip */}
                    <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md mb-3 ${
                      doc.status === 'COMPLETED'
                        ? 'bg-[var(--color-sage-light)] text-[#5a7a3d]'
                        : doc.status === 'PROCESSING'
                        ? 'bg-[var(--color-warm-yellow-light)] text-[#9a8a40]'
                        : doc.status === 'FAILED'
                        ? 'bg-[var(--color-soft-peach-light)] text-[var(--color-muted-coral)]'
                        : 'bg-[var(--color-ivory)] text-[var(--color-ink-muted)]'
                    }`}>
                      {doc.status === 'COMPLETED' ? '● Ready' : doc.status}
                    </span>

                    <h4 className="font-sans text-base font-bold text-[var(--color-ink)] line-clamp-2 leading-snug" title={doc.title}>
                      {doc.title.replace(/\.[^/.]+$/, '')}
                    </h4>
                    <p className="text-xs font-medium text-[var(--color-ink-muted)] mt-1.5">
                      {new Date(doc.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>

                  {/* Action links */}
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--color-light-beige)]">
                    <div className="flex items-center space-x-3">
                      <Link
                        href={`/chat`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                        title="Chat"
                      >
                        <PenTool className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/flashcards/${doc.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                        title="Flashcards"
                      >
                        <Layers className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/quiz/${doc.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
                        title="Quiz"
                      >
                        <BrainCircuit className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <span className="flex items-center text-xs font-semibold text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)] transition-colors">
                      Study <ChevronRight className="h-3 w-3 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <UploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUploadSuccess={fetchDocuments}
      />
    </div>
  );
}
