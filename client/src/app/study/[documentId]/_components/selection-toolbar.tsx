'use client';

import { MessageSquare, Lightbulb, FileText, Copy, Layers, X } from 'lucide-react';

interface SelectionToolbarProps {
  position: { x: number; y: number };
  selectedText: string;
  onAction: (text: string, action: string) => void;
  onClose: () => void;
}

export function SelectionToolbar({ position, selectedText, onAction, onClose }: SelectionToolbarProps) {
  const actions = [
    { id: 'ask', icon: MessageSquare, label: 'Ask AI', color: 'var(--color-lavender-light)' },
    { id: 'explain', icon: Lightbulb, label: 'Explain', color: 'var(--color-warm-yellow-light)' },
    { id: 'simplify', icon: FileText, label: 'Simplify', color: 'var(--color-sage-light)' },
    { id: 'summarize', icon: FileText, label: 'Summarize', color: 'var(--color-dusty-blue-light)' },
    { id: 'flashcard', icon: Layers, label: 'Flashcard', color: 'var(--color-soft-peach-light)' },
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedText);
    onClose();
  };

  // Clamp position so toolbar doesn't overflow viewport
  const x = Math.max(160, Math.min(position.x, window.innerWidth - 160));
  const y = Math.max(50, position.y);

  return (
    <div
      className="selection-toolbar fixed z-50 flex items-center space-x-1 px-2 py-1.5"
      style={{
        left: `${x}px`,
        top: `${y}px`,
        transform: 'translate(-50%, -100%)',
      }}
    >
      {actions.map(({ id, icon: Icon, label, color }) => (
        <button
          key={id}
          onClick={() => onAction(selectedText, id)}
          className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-ivory)] transition-colors whitespace-nowrap"
          title={label}
        >
          <Icon className="h-3 w-3" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}

      <div className="w-px h-5 bg-[var(--color-light-beige)]" />

      <button
        onClick={handleCopy}
        className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-ivory)] transition-colors"
        title="Copy"
      >
        <Copy className="h-3 w-3" />
      </button>

      <button
        onClick={onClose}
        className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-ivory)] transition-colors"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
