'use client';

import { useEffect, useState } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { Layers, ArrowLeft, Check, X, BookOpen, Sparkles } from 'lucide-react';
import Link from 'next/link';

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  status: string;
}

export default function FlashcardsPage() {
  const { documentId } = useParams() as { documentId: string };
  const { getToken, isLoaded } = useAuth();
  const router = useRouter();

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (isLoaded) fetchFlashcards();
  }, [isLoaded, documentId]);

  const fetchFlashcards = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`http://localhost:4000/api/flashcards/${documentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFlashcards(res.data);
    } catch (error) {
      console.error('Failed to fetch flashcards', error);
    }
  };

  const generateNewCards = async () => {
    setIsGenerating(true);
    try {
      const token = await getToken();
      await axios.post('http://localhost:4000/api/flashcards/generate', { documentId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchFlashcards();
    } catch (error) {
      console.error('Failed to generate flashcards', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const markStatus = async (status: string) => {
    try {
      const token = await getToken();
      const card = flashcards[currentIndex];
      await axios.patch(`http://localhost:4000/api/flashcards/${card.id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (currentIndex < flashcards.length - 1) {
        setIsFlipped(false);
        setTimeout(() => setCurrentIndex(prev => prev + 1), 200);
      } else {
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-[var(--color-cream)]">
      <header className="sticky top-0 z-10 bg-[var(--color-cream)]/90 backdrop-blur-md border-b border-[var(--color-light-beige)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center space-x-3">
            <Link href="/dashboard" className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all flex items-center">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Link>
            <div className="h-4 w-px bg-[var(--color-light-beige)]" />
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-[var(--color-sage-light)] rounded-lg">
                <Layers className="h-4 w-4 text-[var(--color-ink)]" />
              </div>
              <h1 className="text-lg font-bold text-[var(--color-ink)]">Flashcards</h1>
            </div>
          </div>
          <UserButton />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6">
        {flashcards.length === 0 ? (
          <div className="text-center bg-[var(--color-warm-white)] p-12 rounded-2xl notebook-border paper-shadow-md max-w-md animate-fade-in-up">
            <div className="p-3 bg-[var(--color-warm-yellow-light)] rounded-xl inline-block mb-4">
              <Sparkles className="h-8 w-8 text-[var(--color-warm-yellow)]" />
            </div>
            <h2 className="text-3xl font-handwriting font-bold text-[var(--color-ink)] mb-2">No cards yet!</h2>
            <p className="text-[var(--color-ink-muted)] font-medium mb-8">Let the AI create flashcards from your notes.</p>
            <button
              onClick={generateNewCards}
              disabled={isGenerating}
              className="bg-[var(--color-sage-light)] text-[var(--color-ink)] font-bold px-8 py-3 rounded-xl notebook-border hover-lift paper-shadow transition-all disabled:opacity-50"
            >
              {isGenerating ? 'Creating cards...' : 'Generate Flashcards'}
            </button>
          </div>
        ) : (
          <div className="w-full max-w-xl animate-fade-in-up">
            <div className="mb-6 text-center text-sm font-bold text-[var(--color-ink-muted)]">
              Card {currentIndex + 1} of {flashcards.length}
            </div>

            {/* Card */}
            <div
              className="relative w-full h-72 cursor-pointer perspective-[1000px]"
              onClick={() => setIsFlipped(!isFlipped)}
            >
              <div
                className="w-full h-full transition-transform duration-500"
                style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0)' }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-[var(--color-warm-white)] rounded-2xl notebook-border paper-shadow-md flex flex-col items-center justify-center p-8"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <span className="absolute top-4 left-5 text-xs font-bold text-[var(--color-muted-coral)] uppercase tracking-wider">Question</span>
                  <h3 className="text-xl font-bold text-[var(--color-ink)] text-center leading-relaxed">{flashcards[currentIndex]?.question}</h3>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-[var(--color-sage-light)] rounded-2xl notebook-border paper-shadow-md flex flex-col items-center justify-center p-8"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  <span className="absolute top-4 left-5 text-xs font-bold text-[#5a7a3d] uppercase tracking-wider">Answer</span>
                  <p className="text-lg font-medium text-[var(--color-ink)] text-center leading-relaxed">{flashcards[currentIndex]?.answer}</p>
                </div>
              </div>
            </div>

            {/* Controls */}
            {isFlipped ? (
              <div className="mt-8 flex justify-center space-x-4 animate-fade-in">
                <button onClick={() => markStatus('LEARNING')} className="flex flex-col items-center group">
                  <div className="p-3 bg-[var(--color-soft-peach-light)] rounded-xl notebook-border hover-lift transition-all">
                    <X className="h-5 w-5 text-[var(--color-muted-coral)]" strokeWidth={2.5} />
                  </div>
                  <span className="mt-1.5 text-xs font-bold text-[var(--color-muted-coral)]">Hard</span>
                </button>
                <button onClick={() => markStatus('REVIEW')} className="flex flex-col items-center group">
                  <div className="p-3 bg-[var(--color-warm-yellow-light)] rounded-xl notebook-border hover-lift transition-all">
                    <BookOpen className="h-5 w-5 text-[#9a8a40]" strokeWidth={2.5} />
                  </div>
                  <span className="mt-1.5 text-xs font-bold text-[#9a8a40]">Good</span>
                </button>
                <button onClick={() => markStatus('MASTERED')} className="flex flex-col items-center group">
                  <div className="p-3 bg-[var(--color-sage-light)] rounded-xl notebook-border hover-lift transition-all">
                    <Check className="h-5 w-5 text-[#5a7a3d]" strokeWidth={2.5} />
                  </div>
                  <span className="mt-1.5 text-xs font-bold text-[#5a7a3d]">Easy</span>
                </button>
              </div>
            ) : (
              <div className="mt-8 text-center text-sm font-medium text-[var(--color-ink-muted)]">
                Tap the card to reveal the answer
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
