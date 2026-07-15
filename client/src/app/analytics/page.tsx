'use client';

import { useEffect, useState } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import axios from 'axios';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { ArrowLeft, Target, TrendingUp, Layers } from 'lucide-react';
import Link from 'next/link';

export default function AnalyticsPage() {
  const { getToken, isLoaded } = useAuth();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isLoaded) {
      fetchAnalytics();
    }
  }, [isLoaded]);

  const fetchAnalytics = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await axios.get('http://localhost:4000/api/analytics/progress', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (error) {
      console.error('Error fetching analytics', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[var(--color-cream)]">
      <div className="flex flex-col items-center animate-fade-in">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-sage)] border-t-transparent mb-4" />
        <p className="text-[var(--color-ink-muted)] font-medium text-sm">Calculating your progress...</p>
      </div>
    </div>;
  }

  if (!data) {
    return <div className="min-h-screen flex items-center justify-center bg-[var(--color-cream)]">
      <div className="text-2xl font-handwriting font-bold text-[var(--color-ink)]">Failed to load report card.</div>
    </div>;
  }

  const flashcardPieData = [
    { name: 'Mastered', value: data.flashcardStats.mastered, color: 'var(--color-sage)' },
    { name: 'Review', value: data.flashcardStats.review, color: 'var(--color-warm-yellow)' },
    { name: 'Learning', value: data.flashcardStats.learning, color: 'var(--color-soft-peach)' },
    { name: 'New', value: data.flashcardStats.new, color: 'var(--color-dusty-blue)' },
  ].filter(item => item.value > 0);

  const quizBarData = [
    { name: 'Average Score', value: data.quizStats.averageScore }
  ];

  return (
    <div className="min-h-screen bg-[var(--color-cream)] relative pb-20">
      <header className="sticky top-0 z-10 bg-[var(--color-cream)]/90 backdrop-blur-md border-b border-[var(--color-light-beige)] mb-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center space-x-3">
            <Link href="/dashboard" className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all flex items-center">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Link>
            <div className="h-4 w-px bg-[var(--color-light-beige)]" />
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-[var(--color-dusty-blue-light)] rounded-lg">
                <TrendingUp className="h-4 w-4 text-[var(--color-ink)]" />
              </div>
              <h1 className="text-lg font-bold text-[var(--color-ink)]">Report Card</h1>
            </div>
          </div>
          <UserButton />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 space-y-10 relative z-0 animate-fade-in-up">
        
        {/* Top Stats - Polaroid Style */}
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="bg-[var(--color-warm-white)] p-3 pb-8 rounded-xl notebook-border paper-shadow hover-lift rotate-[-1deg] flex flex-col items-center">
            <div className="w-full bg-[var(--color-ivory)] rounded-lg border border-[var(--color-light-beige)] h-28 flex flex-col justify-center items-center mb-4">
              <Target className="h-8 w-8 text-[var(--color-dusty-blue)] mb-2" strokeWidth={1.5} />
              <p className="text-4xl font-handwriting font-bold text-[var(--color-ink)]">{data.masteryPercentage}%</p>
            </div>
            <h3 className="font-bold text-sm text-[var(--color-ink)] uppercase tracking-wider">Overall Mastery</h3>
          </div>
          
          <div className="bg-[var(--color-warm-white)] p-3 pb-8 rounded-xl notebook-border paper-shadow hover-lift rotate-[2deg] flex flex-col items-center relative top-2">
            <div className="w-full bg-[var(--color-ivory)] rounded-lg border border-[var(--color-light-beige)] h-28 flex flex-col justify-center items-center mb-4">
              <Layers className="h-8 w-8 text-[var(--color-sage)] mb-2" strokeWidth={1.5} />
              <p className="text-4xl font-handwriting font-bold text-[var(--color-ink)]">{data.flashcardStats.mastered}</p>
            </div>
            <h3 className="font-bold text-sm text-[var(--color-ink)] uppercase tracking-wider">Cards Mastered</h3>
          </div>

          <div className="bg-[var(--color-warm-white)] p-3 pb-8 rounded-xl notebook-border paper-shadow hover-lift rotate-[-1deg] flex flex-col items-center">
            <div className="w-full bg-[var(--color-ivory)] rounded-lg border border-[var(--color-light-beige)] h-28 flex flex-col justify-center items-center mb-4">
              <TrendingUp className="h-8 w-8 text-[var(--color-lavender)] mb-2" strokeWidth={1.5} />
              <p className="text-4xl font-handwriting font-bold text-[var(--color-ink)]">{data.quizStats.totalQuizzes}</p>
            </div>
            <h3 className="font-bold text-sm text-[var(--color-ink)] uppercase tracking-wider">Quizzes Finished</h3>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-2 mt-8">
          {/* Flashcard Stats - Scrapbook Frame */}
          <div className="bg-[var(--color-ivory)] p-8 rounded-2xl notebook-border relative">
            <h3 className="text-2xl font-handwriting font-bold text-[var(--color-ink)] mb-6 text-center">Memory Breakdown</h3>
            
            <div className="bg-[var(--color-warm-white)] rounded-xl notebook-border p-4 paper-shadow">
              {flashcardPieData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={flashcardPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="var(--color-cream)"
                        strokeWidth={3}
                      >
                        {flashcardPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ 
                          backgroundColor: 'var(--color-warm-white)',
                          borderColor: 'var(--color-light-beige)',
                          borderRadius: '12px',
                          boxShadow: '0 4px 12px rgba(61, 58, 54, 0.08)',
                          color: 'var(--color-ink)',
                          fontWeight: 'bold',
                          fontSize: '0.875rem'
                        }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center text-[var(--color-ink-muted)] font-handwriting text-xl">
                  No flashcard data available yet.
                </div>
              )}
            </div>
            
            <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs font-bold text-[var(--color-ink)]">
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-[var(--color-sage)] mr-2"></span> Mastered</div>
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-[var(--color-warm-yellow)] mr-2"></span> Review</div>
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-[var(--color-soft-peach)] mr-2"></span> Learning</div>
              <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-[var(--color-dusty-blue)] mr-2"></span> New</div>
            </div>
          </div>

          {/* Quiz Stats */}
          <div className="bg-[var(--color-ivory)] p-8 rounded-2xl notebook-border relative">
            <h3 className="text-2xl font-handwriting font-bold text-[var(--color-ink)] mb-6 text-center">Quiz Grades</h3>
            
            <div className="bg-[var(--color-warm-white)] rounded-xl notebook-border p-4 paper-shadow">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={quizBarData}>
                    <XAxis dataKey="name" tick={{ fontFamily: 'var(--font-sans)', fontWeight: 'bold', fill: 'var(--color-ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tickFormatter={(val) => `${val}%`} tick={{ fontFamily: 'var(--font-sans)', fontWeight: 'bold', fill: 'var(--color-ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip 
                      formatter={(val) => `${val}%`} 
                      contentStyle={{ 
                        backgroundColor: 'var(--color-warm-white)',
                        borderColor: 'var(--color-light-beige)',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(61, 58, 54, 0.08)',
                        color: 'var(--color-ink)',
                        fontWeight: 'bold',
                        fontSize: '0.875rem'
                      }} 
                      cursor={{ fill: 'var(--color-ivory)' }}
                    />
                    <Bar dataKey="value" fill="var(--color-dusty-blue-light)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
