'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '@clerk/nextjs';
import { Send, Sparkles, BookOpen, Layers, BrainCircuit, FileText, PenTool } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  id: string;
  role: 'USER' | 'AI';
  content: string;
}

interface AiCompanionProps {
  chatId: string;
  documentTitle: string;
  pendingPrompt: string | null;
  onPromptConsumed: () => void;
}

const SUGGESTIONS = [
  { icon: Sparkles, text: 'Explain this chapter', prompt: 'Explain the main concepts of this document in simple terms.' },
  { icon: FileText, text: 'Summarize the key points', prompt: 'Summarize the key points of this study material.' },
  { icon: Layers, text: 'Generate flashcards', prompt: 'Create 5 flashcards from this study material with questions and answers.' },
  { icon: BrainCircuit, text: 'Create MCQ quiz', prompt: 'Create 5 multiple choice questions from this study material.' },
  { icon: BookOpen, text: 'Important formulas', prompt: 'List all important formulas, equations, or key facts from this material.' },
  { icon: PenTool, text: 'Revision notes', prompt: 'Create concise revision notes from this study material.' },
];

export function AiCompanion({ chatId, documentTitle, pendingPrompt, onPromptConsumed }: AiCompanionProps) {
  const { getToken } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch existing messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch(`http://localhost:4000/api/chats/${chatId}/messages`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setMessages(data);
      } catch (error) {
        console.error('Error fetching messages', error);
      }
    };
    fetchMessages();
  }, [chatId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle pending prompt from selection toolbar
  useEffect(() => {
    if (pendingPrompt) {
      sendMessage(pendingPrompt);
      onPromptConsumed();
    }
  }, [pendingPrompt]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'USER', content };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const aiMessageId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: aiMessageId, role: 'AI', content: '' }]);

    try {
      const token = await getToken();
      const response = await fetch(`http://localhost:4000/api/chats/${chatId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      });

      if (!response.body) throw new Error('No readable stream');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let buffer = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;

        if (value) {
          buffer += decoder.decode(value, { stream: true });
          
          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const chunk = buffer.slice(0, boundary).trim();
            buffer = buffer.slice(boundary + 2);
            
            if (chunk.startsWith('data: ')) {
              const dataStr = chunk.slice(6);
              if (dataStr === '[DONE]') {
                done = true;
                break;
              }
              try {
                const data = JSON.parse(dataStr);
                if (data.text) {
                  setMessages(prev => prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, content: msg.content + data.text }
                      : msg
                  ));
                }
              } catch (e) {
                console.error('Error parsing SSE data:', e, dataStr);
              }
            }
            boundary = buffer.indexOf('\n\n');
          }
        }
      }
    } catch (error) {
      setMessages(prev => prev.map(msg =>
        msg.id === aiMessageId
          ? { ...msg, content: "I couldn't process that. Please try again." }
          : msg
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--color-cream)]">
      {/* Panel header */}
      <div className="shrink-0 px-4 py-3 border-b border-[var(--color-light-beige)]">
        <div className="flex items-center space-x-2">
          <div className="p-1 bg-[var(--color-lavender-light)] rounded-lg">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-lavender)]" />
          </div>
          <h2 className="text-sm font-bold text-[var(--color-ink)]">AI Study Companion</h2>
        </div>
        <p className="text-[10px] text-[var(--color-ink-muted)] mt-0.5 truncate font-medium">
          Studying: {documentTitle.replace(/\.[^/.]+$/, '')}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="p-3 bg-[var(--color-lavender-light)] rounded-xl mb-4">
              <BookOpen className="h-6 w-6 text-[var(--color-lavender)]" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-1 font-handwriting text-xl">
              Ready to help you study!
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)] mb-6 max-w-[240px]">
              Select text in your document or try one of these:
            </p>

            {/* Suggestion chips */}
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map(({ icon: Icon, text, prompt }) => (
                <button
                  key={text}
                  onClick={() => sendMessage(prompt)}
                  className="suggestion-chip text-xs"
                >
                  <Icon className="h-3 w-3 mr-1" />
                  {text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'USER' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              <div
                className={`max-w-[90%] px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'USER' ? 'chat-bubble-user' : 'chat-bubble-ai prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-[var(--color-sage-light)] prose-pre:text-[var(--color-ink)] prose-pre:rounded-lg prose-pre:p-3 prose-code:text-[var(--color-ink)] prose-code:bg-[var(--color-soft-peach)] prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none'
                }`}
              >
                {msg.content ? (
                  msg.role === 'AI' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  ) : (
                    msg.content
                  )
                ) : (
                  <div className="typing-indicator flex space-x-1 py-1">
                    <span /><span /><span />
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions row when there are messages */}
      {messages.length > 0 && !isLoading && (
        <div className="shrink-0 px-4 pb-2 flex overflow-x-auto space-x-2 scrollbar-none">
          {SUGGESTIONS.slice(0, 3).map(({ text, prompt }) => (
            <button
              key={text}
              onClick={() => sendMessage(prompt)}
              className="suggestion-chip text-[11px] shrink-0"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="shrink-0 p-3 border-t border-[var(--color-light-beige)]">
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your notes..."
            className="flex-1 px-3.5 py-2.5 bg-[var(--color-ivory)] text-[var(--color-ink)] text-sm font-medium rounded-xl notebook-border placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-sage)] transition-colors"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2.5 bg-[var(--color-sage-light)] text-[var(--color-ink)] rounded-xl notebook-border disabled:opacity-40 hover:bg-[var(--color-sage)] transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
