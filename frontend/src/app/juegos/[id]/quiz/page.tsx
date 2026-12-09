import type { Metadata } from 'next';
import { Suspense } from 'react';
import { QuizRoute } from '@/components/quiz/quiz-runner';

export const metadata: Metadata = { title: 'Quiz · Puntajes con criterio' };

export default function QuizPage() {
  return (
    <main className="mx-auto max-w-5xl p-8">
      {/* El id sale de la URL, que solo se conoce al pedir la página. */}
      <Suspense fallback={<p className="text-muted-foreground">Cargando quiz…</p>}>
        <QuizRoute />
      </Suspense>
    </main>
  );
}
