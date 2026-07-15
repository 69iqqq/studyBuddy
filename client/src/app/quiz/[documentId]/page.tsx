'use client';

import { useEffect, useState } from 'react';
import { useAuth, UserButton } from '@clerk/nextjs';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { CheckCircle, ArrowLeft, BrainCircuit, PenTool, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function QuizPage() {
  const { documentId } = useParams() as { documentId: string };
  const { getToken, isLoaded } = useAuth();
  
  const [quiz, setQuiz] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchQuiz = async () => {
    try {
      const token = await getToken();
      const res = await axios.get(`http://localhost:4000/api/quizzes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const docQuiz = res.data.find((q: any) => q.documentId === documentId);
      if (docQuiz) setQuiz(docQuiz);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (isLoaded) fetchQuiz();
  }, [isLoaded, documentId]);

  const generateQuiz = async () => {
    setIsGenerating(true);
    try {
      const token = await getToken();
      await axios.post('http://localhost:4000/api/quizzes/generate', { documentId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchQuiz();
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const submitAnswer = async (questionId: string, type: string) => {
    setIsSubmitting(true);
    try {
      const token = await getToken();
      const answer = answers[questionId];
      
      if (type === 'MCQ') {
        const question = quiz.questions.find((q: any) => q.id === questionId);
        const isCorrect = question.correctAnswer === answer;
        setResults(prev => ({ ...prev, [questionId]: { isCorrect, feedback: isCorrect ? 'Spot on!' : `Incorrect. The correct answer is: ${question.correctAnswer}` }}));
      } else {
        const res = await axios.post('http://localhost:4000/api/quizzes/evaluate', 
          { questionId, userAnswer: answer },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setResults(prev => ({ ...prev, [questionId]: res.data }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-cream)] pb-20 relative">
      <header className="sticky top-0 z-10 bg-[var(--color-cream)]/90 backdrop-blur-md border-b border-[var(--color-light-beige)] mb-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center space-x-3">
            <Link href="/dashboard" className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-lg hover:bg-[var(--color-ivory)] transition-all flex items-center">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Link>
            <div className="h-4 w-px bg-[var(--color-light-beige)]" />
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-[var(--color-lavender-light)] rounded-lg">
                <BrainCircuit className="h-4 w-4 text-[var(--color-ink)]" />
              </div>
              <h1 className="text-lg font-bold text-[var(--color-ink)]">Pop Quiz Worksheet</h1>
            </div>
          </div>
          <UserButton />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4">
        {!quiz ? (
          <div className="bg-[var(--color-warm-white)] rounded-2xl notebook-border paper-shadow-lg p-12 text-center relative max-w-md mx-auto animate-fade-in-up">
            <div className="inline-block p-4 bg-[var(--color-lavender-light)] rounded-2xl mb-6">
              <BrainCircuit className="h-10 w-10 text-[var(--color-lavender)]" />
            </div>
            <h2 className="text-3xl font-handwriting font-bold text-[var(--color-ink)] mb-2">Pop Quiz Time</h2>
            <p className="text-[var(--color-ink-muted)] font-medium mb-8">Have the AI write up a quick worksheet for you to test your knowledge.</p>
            <button 
              onClick={generateQuiz} disabled={isGenerating}
              className="bg-[var(--color-sage-light)] text-[var(--color-ink)] px-8 py-3 font-bold rounded-xl notebook-border hover-lift paper-shadow transition-all disabled:opacity-50 inline-flex items-center"
            >
              {isGenerating ? 'Writing questions...' : <><Sparkles className="h-4 w-4 mr-2" /> Generate Worksheet</>}
            </button>
          </div>
        ) : (
          <div className="bg-[var(--color-warm-white)] notebook-border-strong paper-shadow-lg rounded-none relative animate-fade-in-up">
            
            {/* Binder holes left side */}
            <div className="absolute top-20 -left-2 w-4 h-4 rounded-full bg-[var(--color-cream)] border-2 border-[var(--color-ink)] z-10"></div>
            <div className="absolute top-1/2 -left-2 w-4 h-4 rounded-full bg-[var(--color-cream)] border-2 border-[var(--color-ink)] -translate-y-1/2 z-10"></div>
            <div className="absolute bottom-20 -left-2 w-4 h-4 rounded-full bg-[var(--color-cream)] border-2 border-[var(--color-ink)] z-10"></div>

            {/* Red margin line */}
            <div className="absolute top-0 bottom-0 left-12 w-0.5 bg-[var(--color-muted-coral)] opacity-30 z-0"></div>
            
            <div className="p-8 sm:p-12 pl-16 sm:pl-20 relative z-0 space-y-12 bg-lined-paper">
              
              <div className="text-center mb-8 bg-[var(--color-warm-white)]/90 py-3 px-6 inline-block notebook-border rotate-[-2deg]">
                <h2 className="text-3xl font-handwriting font-bold text-[var(--color-ink)]">Name: ______________</h2>
                <h2 className="text-2xl font-handwriting font-bold text-[var(--color-ink)] mt-2">Date: {new Date().toLocaleDateString()}</h2>
              </div>

              {quiz.questions.map((q: any, index: number) => (
                <div key={q.id} className="bg-[var(--color-warm-white)]/95 p-5 notebook-border relative paper-shadow hover-lift transition-all">
                  <div className="absolute -left-12 top-4 text-2xl font-handwriting font-bold text-[var(--color-ink)]">
                    {index + 1}.
                  </div>
                  <div className="mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-lavender)] mb-2 block border-b border-[var(--color-light-beige)] inline-block pb-1">
                      {q.type}
                    </span>
                    <h3 className="text-lg font-bold text-[var(--color-ink)] leading-relaxed">{q.question}</h3>
                  </div>

                  {q.type === 'MCQ' ? (
                    <div className="space-y-2 mt-4">
                      {q.options.map((opt: string) => (
                        <label key={opt} className={`flex items-start p-3 rounded-xl cursor-pointer transition-all border ${
                          answers[q.id] === opt ? 'border-[var(--color-sage)] bg-[var(--color-sage-light)]/30' : 'border-transparent hover:bg-[var(--color-ivory)]'
                        }`}>
                          <div className={`mt-0.5 mr-3 flex-shrink-0 w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center ${
                            answers[q.id] === opt ? 'border-[var(--color-sage)] bg-[var(--color-sage)]' : 'border-[var(--color-ink-muted)]'
                          }`}>
                            {answers[q.id] === opt && <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-warm-white)]"></div>}
                          </div>
                          <input 
                            type="radio" name={`question-${q.id}`} value={opt} className="hidden"
                            onChange={(e) => setAnswers(prev => ({...prev, [q.id]: e.target.value}))}
                          />
                          <span className="text-[var(--color-ink)] font-medium leading-relaxed text-sm">{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea 
                      className="w-full mt-4 p-4 rounded-xl notebook-border bg-[var(--color-ivory)] text-[var(--color-ink)] font-handwriting text-xl focus:outline-none focus:border-[var(--color-sage)]" 
                      rows={4} placeholder="Write your answer here..."
                      onChange={(e) => setAnswers(prev => ({...prev, [q.id]: e.target.value}))}
                    />
                  )}

                  <div className="mt-6">
                    {!results[q.id] ? (
                      <button 
                        onClick={() => submitAnswer(q.id, q.type)}
                        disabled={!answers[q.id] || isSubmitting}
                        className="flex items-center space-x-2 bg-[var(--color-warm-yellow-light)] text-[var(--color-ink)] px-4 py-2 rounded-lg notebook-border font-bold hover-lift disabled:opacity-50 text-sm"
                      >
                        <PenTool className="h-4 w-4" /> <span>Grade Answer</span>
                      </button>
                    ) : (
                      <div className="mt-4 p-4 bg-[var(--color-ivory)] rounded-xl notebook-border flex items-start space-x-3 rotate-[1deg]">
                        <CheckCircle className={`h-6 w-6 shrink-0 ${results[q.id].isCorrect ? 'text-[#5a7a3d]' : 'text-[var(--color-muted-coral)]'}`} />
                        <div>
                          <h4 className={`text-xl font-handwriting font-bold ${results[q.id].isCorrect ? 'text-[#5a7a3d]' : 'text-[var(--color-muted-coral)]'}`}>
                            {results[q.id].isCorrect ? 'A+! Spot on!' : 'Needs some work.'}
                          </h4>
                          <p className="mt-1 text-sm font-medium text-[var(--color-ink-muted)]">{results[q.id].feedback}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
