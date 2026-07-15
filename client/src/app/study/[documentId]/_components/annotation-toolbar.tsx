'use client';

import { PenTool, Highlighter, Eraser, Palette, X } from 'lucide-react';

export type Tool = 'pen' | 'highlighter' | 'eraser' | null;

interface AnnotationToolbarProps {
  activeTool: Tool;
  onToolSelect: (tool: Tool) => void;
  color: string;
  onColorSelect: (color: string) => void;
}

const COLORS = [
  'var(--color-sage)',
  'var(--color-coral)',
  'var(--color-lavender)',
  'var(--color-ink)',
  '#FCD34D', // Yellow highlight
  '#60A5FA', // Blue highlight
];

export function AnnotationToolbar({ activeTool, onToolSelect, color, onColorSelect }: AnnotationToolbarProps) {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in flex items-center space-x-2 bg-[var(--color-ivory)] notebook-border paper-shadow px-4 py-2 rounded-2xl">
      <div className="flex space-x-1 border-r border-[var(--color-soft-peach-dark)] pr-3">
        <button
          onClick={() => onToolSelect('pen')}
          className={`p-2 rounded-xl transition-all ${
            activeTool === 'pen' 
              ? 'bg-[var(--color-sage-light)] text-[var(--color-ink)]' 
              : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-soft-peach-light)] hover:text-[var(--color-ink)]'
          }`}
          title="Pen"
        >
          <PenTool size={20} />
        </button>
        <button
          onClick={() => onToolSelect('highlighter')}
          className={`p-2 rounded-xl transition-all ${
            activeTool === 'highlighter' 
              ? 'bg-[var(--color-sage-light)] text-[var(--color-ink)]' 
              : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-soft-peach-light)] hover:text-[var(--color-ink)]'
          }`}
          title="Highlighter"
        >
          <Highlighter size={20} />
        </button>
        <button
          onClick={() => onToolSelect('eraser')}
          className={`p-2 rounded-xl transition-all ${
            activeTool === 'eraser' 
              ? 'bg-[var(--color-sage-light)] text-[var(--color-ink)]' 
              : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-soft-peach-light)] hover:text-[var(--color-ink)]'
          }`}
          title="Eraser"
        >
          <Eraser size={20} />
        </button>
      </div>

      <div className="flex space-x-2 pl-1 pr-3 border-r border-[var(--color-soft-peach-dark)]">
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => {
              onColorSelect(c);
              if (activeTool === 'eraser' || !activeTool) onToolSelect('pen');
            }}
            className={`w-6 h-6 rounded-full transition-all flex items-center justify-center ${
              color === c ? 'ring-2 ring-offset-2 ring-[var(--color-sage)] scale-110' : 'hover:scale-110'
            }`}
            style={{ backgroundColor: c }}
            title={`Select color ${c}`}
          />
        ))}
      </div>

      <button
        onClick={() => onToolSelect(null)}
        className="p-2 ml-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-coral-light)] hover:text-[var(--color-coral)] rounded-xl transition-all"
        title="Close Annotation Tools"
      >
        <X size={20} />
      </button>
    </div>
  );
}
