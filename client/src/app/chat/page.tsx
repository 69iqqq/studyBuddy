'use client';

import { useEffect, useState } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import axios from 'axios';
import { MessageSquare, ArrowRight, PenTool, Trash2, BookOpen, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function ChatSelectionPage() {
  const [chats, setChats] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const { getToken, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded) fetchData();
  }, [isLoaded]);

  const fetchData = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const [chatsRes, docsRes] = await Promise.all([
        axios.get('http://localhost:4000/api/chats', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:4000/api/documents', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setChats(chatsRes.data);
      setDocuments(docsRes.data);
    } catch (error) {
      console.error('Error fetching data', error);
    }
  };

  const createNewChat = async (documentId: string, title: string) => {
    try {
      const token = await getToken();
      const res = await axios.post('http://localhost:4000/api/chats', { documentId, title }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      router.push(`/chat/${res.data.id}`);
    } catch (error) {
      console.error('Failed to create chat', error);
    }
  };

  const deleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this chat history?')) return;
    try {
      const token = await getToken();
      if (!token) return;
      await axios.delete(`http://localhost:4000/api/chats/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[var(--color-cream)]/90 backdrop-blur-md border-b border-[var(--color-light-beige)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-[var(--color-lavender-light)] rounded-lg notebook-border rotate-[2deg]">
              <PenTool className="h-5 w-5 text-[var(--color-ink)]" strokeWidth={1.5} />
            </div>
            <h1 className="text-2xl font-handwriting font-bold text-[var(--color-ink)]">Notes & Chat</h1>
          </div>
          <nav className="hidden md:flex items-center space-x-1">
            {[
              { href: '/dashboard', label: 'Library', active: false },
              { href: '/chat', label: 'Notes & Chat', active: true },
              { href: '/analytics', label: 'Progress', active: false },
            ].map(item => (
              <Link key={item.href} href={item.href}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${item.active ? 'bg-[var(--color-ivory)] text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-ivory)]'}`}
              >{item.label}</Link>
            ))}
          </nav>
          <UserButton />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col md:flex-row flex-1 gap-10 px-5 py-10">
        {/* Recent Chats */}
        <div className="w-full md:w-1/3 flex flex-col">
          <h2 className="mb-4 text-2xl font-handwriting font-bold text-[var(--color-ink)]">Past Conversations</h2>
          <div className="flex-1 space-y-3 overflow-y-auto pr-2">
            {chats.length === 0 ? (
              <div className="p-6 bg-[var(--color-ivory)] rounded-xl notebook-border text-center">
                <p className="text-sm font-medium text-[var(--color-ink-muted)]">No conversations yet.</p>
              </div>
            ) : (
              chats.map(chat => (
                <div
                  key={chat.id}
                  onClick={() => router.push(`/chat/${chat.id}`)}
                  className="group relative flex items-center bg-[var(--color-warm-white)] notebook-border p-3.5 paper-shadow hover-lift cursor-pointer transition-all"
                >
                  <div className="flex items-center space-x-3 pr-8 flex-1 min-w-0">
                    <div className="p-1.5 bg-[var(--color-lavender-light)] rounded-lg shrink-0">
                      <MessageSquare className="h-3.5 w-3.5 text-[var(--color-lavender)]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[var(--color-ink)] truncate">{chat.title}</h3>
                      <p className="text-[10px] font-medium text-[var(--color-ink-muted)]">{new Date(chat.updatedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => deleteChat(chat.id, e)}
                    className="absolute right-3 p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-muted-coral)] rounded-lg hover:bg-[var(--color-soft-peach-light)] transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Start new session */}
        <div className="flex-1">
          <h2 className="mb-4 text-2xl font-handwriting font-bold text-[var(--color-ink)]">Start a new study session</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* General Chat */}
            <div
              onClick={() => createNewChat('', 'General Notes')}
              className="group flex cursor-pointer flex-col justify-between bg-[var(--color-warm-white)] p-5 rounded-xl notebook-border paper-shadow hover-lift transition-all"
            >
              <div>
                <div className="p-2 bg-[var(--color-dusty-blue-light)] rounded-lg w-fit mb-3">
                  <MessageSquare className="h-5 w-5 text-[var(--color-dusty-blue)]" strokeWidth={1.5} />
                </div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">General Assistant</h3>
                <p className="mt-1 text-xs font-medium text-[var(--color-ink-muted)]">Chat without specific document context.</p>
              </div>
              <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)] transition-colors">
                Start Chatting <ArrowRight className="ml-1.5 h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            {/* Document options */}
            {documents.filter(d => d.status === 'COMPLETED').map((doc, i) => {
              const colors = ['var(--color-sage-light)', 'var(--color-lavender-light)', 'var(--color-soft-peach-light)'];
              return (
                <div
                  key={doc.id}
                  onClick={() => createNewChat(doc.id, `Notes on: ${doc.title}`)}
                  className="group flex cursor-pointer flex-col justify-between bg-[var(--color-warm-white)] p-5 rounded-xl notebook-border paper-shadow hover-lift transition-all"
                >
                  <div>
                    <h3 className="text-base font-bold text-[var(--color-ink)] line-clamp-2">{doc.title.replace(/\.[^/.]+$/, '')}</h3>
                    <p className="mt-1 text-xs font-medium text-[var(--color-ink-muted)]">Study this material with AI.</p>
                  </div>
                  <div className="mt-4 flex items-center text-xs font-bold text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)] transition-colors">
                    Open Notebook <ArrowRight className="ml-1.5 h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
