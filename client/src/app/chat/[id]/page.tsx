'use client';

import { useEffect, useState, useRef } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { ArrowLeft, Send, User, Sparkles } from 'lucide-react';
import Link from 'next/link';

interface Message {
  id: string;
  role: 'USER' | 'AI';
  content: string;
}

export default function ActiveChatPage() {
  const { id } = useParams() as { id: string };
  const { getToken, isLoaded } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLoaded) fetchMessages();
  }, [isLoaded, id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`http://localhost:4000/api/chats/${id}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setMessages(data);
    } catch (error) {
      console.error('Error fetching messages', error);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'USER', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const aiMessageId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: aiMessageId, role: 'AI', content: '' }]);

    try {
      const token = await getToken();
      const response = await fetch(`http://localhost:4000/api/chats/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: userMessage.content })
      });

      if (!response.body) throw new Error('No readable stream');
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split('\n')) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6);
              if (dataStr === '[DONE]') { done = true; break; }
              try {
                const data = JSON.parse(dataStr);
                if (data.text) {
                  setMessages(prev => prev.map(msg =>
                    msg.id === aiMessageId ? { ...msg, content: msg.content + data.text } : msg
                  ));
                }
              } catch (e) {}
            }
          }
        }
      }
    } catch (error) {
      setMessages(prev => prev.map(msg =>
        msg.id === aiMessageId ? { ...msg, content: "Something went wrong. Please try again." } : msg
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[var(--color-cream)]">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-light-beige)] bg-[var(--color-cream)] px-5">
        <div className="flex items-center space-x-3">
          <Link href="/chat" className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="h-4 w-px bg-[var(--color-light-beige)]" />
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4 text-[var(--color-lavender)]" />
            <h1 className="text-sm font-bold text-[var(--color-ink)]">Study Session</h1>
          </div>
        </div>
        <UserButton />
      </header>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-2xl space-y-4">
          {messages.length === 0 ? (
            <div className="flex h-[50vh] flex-col items-center justify-center text-center">
              <div className="p-3 bg-[var(--color-lavender-light)] rounded-xl mb-4">
                <Sparkles className="h-8 w-8 text-[var(--color-lavender)]" strokeWidth={1.5} />
              </div>
              <h2 className="text-2xl font-handwriting font-bold text-[var(--color-ink)]">Ready to study?</h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Ask me anything about your material.</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'USER' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className={`max-w-[80%] px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'USER' ? 'chat-bubble-user' : 'chat-bubble-ai'
                }`}>
                  <div className="whitespace-pre-wrap">
                    {msg.content || (
                      <div className="typing-indicator flex space-x-1 py-1">
                        <span /><span /><span />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 bg-[var(--color-cream)] p-4 border-t border-[var(--color-light-beige)]">
        <div className="mx-auto max-w-2xl">
          <form onSubmit={sendMessage} className="flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about your notes..."
              className="flex-1 px-4 py-3 bg-[var(--color-ivory)] text-[var(--color-ink)] text-sm font-medium rounded-xl notebook-border placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-sage)] transition-colors"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-3 bg-[var(--color-sage-light)] text-[var(--color-ink)] rounded-xl notebook-border disabled:opacity-40 hover:bg-[var(--color-sage)] transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
