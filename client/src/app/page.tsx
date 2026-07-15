import Link from 'next/link';
import { BookOpen, Sparkles, PenTool, Layers, BrainCircuit } from 'lucide-react';
import { auth } from '@clerk/nextjs/server';

export default async function Home() {
  const { userId } = await auth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-6">

      {/* Watercolor decorative blobs */}
      <div className="absolute top-16 left-16 w-72 h-72 bg-[#dce8d0] watercolor-blob animate-gentle-float" />
      <div className="absolute top-32 right-24 w-56 h-56 bg-[#d4e2f0] watercolor-blob animate-gentle-float" style={{ animationDelay: '1s' }} />
      <div className="absolute -bottom-16 left-1/4 w-80 h-80 bg-[#f5efd4] watercolor-blob animate-gentle-float" style={{ animationDelay: '2s' }} />
      <div className="absolute bottom-24 right-1/3 w-48 h-48 bg-[#e6ddf0] watercolor-blob" />

      {/* Main content */}
      <main className="relative z-10 flex flex-col items-center text-center max-w-2xl animate-fade-in-up">

        {/* Logo mark */}
        <div className="relative mb-10">
          <div className="p-5 bg-[var(--color-warm-white)] notebook-border paper-shadow-md rotate-[-3deg]">
            <BookOpen className="h-14 w-14 text-[var(--color-ink)]" strokeWidth={1.5} />
          </div>
          <div className="absolute -top-3 -right-3 p-1.5 bg-[var(--color-warm-yellow-light)] rounded-full notebook-border">
            <Sparkles className="h-5 w-5 text-[var(--color-muted-coral)]" strokeWidth={2} />
          </div>
        </div>

        <h1 className="text-6xl md:text-7xl font-handwriting font-bold text-[var(--color-ink)] mb-4 leading-tight">
          AI Study Buddy
        </h1>

        <p className="text-lg md:text-xl text-[var(--color-ink-light)] font-medium mb-12 max-w-lg leading-relaxed">
          Your cozy, intelligent study journal. Upload your notes, read beautifully, and let AI help you learn — all inside a handcrafted notebook.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {[
            { icon: PenTool, label: 'Smart Notes', color: 'var(--color-sage-light)' },
            { icon: Layers, label: 'Flashcards', color: 'var(--color-dusty-blue-light)' },
            { icon: BrainCircuit, label: 'AI Quizzes', color: 'var(--color-lavender-light)' },
            { icon: Sparkles, label: 'PDF Reader', color: 'var(--color-soft-peach-light)' },
          ].map(({ icon: Icon, label, color }) => (
            <span
              key={label}
              className="suggestion-chip"
              style={{ background: color, borderColor: 'transparent' }}
            >
              <Icon className="h-3.5 w-3.5 mr-1.5 text-[var(--color-ink-light)]" />
              {label}
            </span>
          ))}
        </div>

        {/* CTA Button */}
        <div className="flex flex-col sm:flex-row gap-4">
          {userId ? (
            <Link
              href="/dashboard"
              className="group inline-flex items-center justify-center bg-[var(--color-sage-light)] text-[var(--color-ink)] font-bold text-lg px-8 py-4 rounded-xl notebook-border-strong hover-lift paper-shadow-md transition-all"
            >
              <BookOpen className="mr-2.5 h-5 w-5 group-hover:rotate-[-6deg] transition-transform" />
              Open My Library
            </Link>
          ) : (
            <Link
              href="/sign-in"
              className="group inline-flex items-center justify-center bg-[var(--color-warm-yellow-light)] text-[var(--color-ink)] font-bold text-lg px-8 py-4 rounded-xl notebook-border-strong hover-lift paper-shadow-md transition-all"
            >
              <PenTool className="mr-2.5 h-5 w-5 group-hover:rotate-12 transition-transform" />
              Start Studying
            </Link>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="absolute bottom-8 text-[var(--color-ink-muted)] font-handwriting text-lg">
        Handcrafted for focused studying ✦
      </footer>
    </div>
  );
}
