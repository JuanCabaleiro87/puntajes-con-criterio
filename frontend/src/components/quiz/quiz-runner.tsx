'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';
import { ApiError, HTTP_CONFLICT, HTTP_NOT_FOUND, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { GameNotFound } from '@/components/games/game-not-found';
import { useToast } from '@/components/toaster';
import { Button, buttonVariants } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useGame } from '@/lib/games/use-games';
import {
  cooldownMessage,
  PASSED_MESSAGE,
  QUESTIONS_CHANGED_MESSAGE,
} from '@/lib/quiz/quiz-messages';
import {
  type QuizQuestion,
  type QuizState,
  quizQueryKey,
  useAnswerQuiz,
  useQuizState,
  useStartQuiz,
} from '@/lib/quiz/use-quiz';

interface QuestionFormProps {
  question: QuizQuestion;
  pending: boolean;
  onAnswer: (option: number) => void;
}

/** Una pregunta con sus 4 opciones. Se responde eligiendo una y confirmando. */
function QuestionForm({ question, pending, onAnswer }: QuestionFormProps) {
  const [choice, setChoice] = useState('');
  const textId = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (choice !== '') onAnswer(Number(choice));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">
        Pregunta {question.position} de {question.total}
      </h2>
      <p id={textId} className="text-lg">
        {question.text}
      </p>
      <RadioGroup
        aria-labelledby={textId}
        value={choice}
        onValueChange={(value) => setChoice(String(value))}
      >
        {question.options.map((option, index) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-3 rounded-md border p-3 has-data-checked:border-primary"
          >
            <RadioGroupItem value={String(index)} aria-label={option} />
            <span>{option}</span>
          </label>
        ))}
      </RadioGroup>
      <Button type="submit" className="self-start" disabled={choice === '' || pending}>
        Responder
      </Button>
    </form>
  );
}

function BackToGame({ gameId }: { gameId: string }) {
  return (
    <Link href={`/juegos/${gameId}`} className={buttonVariants({ variant: 'outline' })}>
      Volver al juego
    </Link>
  );
}

interface QuizStepProps {
  gameId: string;
  state: QuizState;
  starting: boolean;
  answering: boolean;
  onStart: () => void;
  onAnswer: (position: number, option: number) => void;
}

/** Lo que corresponde mostrar según el estado del quiz. */
function QuizStep({ gameId, state, starting, answering, onStart, onAnswer }: QuizStepProps) {
  switch (state.status) {
    case 'AVAILABLE':
      return state.questionsChanged ? (
        <>
          <p role="status">{QUESTIONS_CHANGED_MESSAGE}</p>
          <Button className="self-start" disabled={starting} onClick={onStart}>
            Empezar de nuevo
          </Button>
        </>
      ) : (
        <>
          <p>
            Son 3 preguntas sobre el juego, de a una. Si le errás a una, el quiz se termina y vas a
            poder volver a intentarlo recién en 7 días. Nada de googlear, eh.
          </p>
          <Button className="self-start" disabled={starting} onClick={onStart}>
            Empezar el quiz
          </Button>
        </>
      );
    case 'IN_PROGRESS': {
      const { question } = state;
      if (!question) return null;
      return (
        <QuestionForm
          key={question.position}
          question={question}
          pending={answering}
          onAnswer={(option) => onAnswer(question.position, option)}
        />
      );
    }
    case 'PASSED':
      return (
        <>
          <p>{PASSED_MESSAGE}</p>
          <BackToGame gameId={gameId} />
        </>
      );
    case 'COOLDOWN':
      return (
        <>
          <p>{cooldownMessage(state.retryAt)}</p>
          <BackToGame gameId={gameId} />
        </>
      );
    default: {
      // Si la API suma un estado, TypeScript marca acá que falta mostrarlo.
      const unknownStatus: never = state.status;
      throw new Error(`Estado del quiz desconocido: ${String(unknownStatus)}`);
    }
  }
}

/** El quiz de un juego: las reglas, una pregunta por vez y el resultado. */
export function QuizRunner({ gameId }: { gameId: string }) {
  const game = useGame(gameId);
  const quiz = useQuizState(gameId);
  const start = useStartQuiz(gameId);
  const answer = useAnswerQuiz(gameId);
  const toast = useToast();
  const queryClient = useQueryClient();

  const reloadState = () => queryClient.invalidateQueries({ queryKey: quizQueryKey(gameId) });
  const onError = (error: Error) => {
    const status = error instanceof ApiError ? error.status : undefined;
    if (status === HTTP_CONFLICT) {
      toast.add({
        title: 'Esa respuesta llegó tarde',
        description: 'Esa ya no era la pregunta actual: te mostramos dónde quedó el quiz.',
      });
    } else if (status !== HTTP_NOT_FOUND) {
      toast.add({
        title: 'No pudimos guardar tu respuesta',
        description: UNEXPECTED_ERROR_MESSAGE,
      });
    }
    void reloadState();
  };

  if (quiz.isPending) return <p className="text-muted-foreground">Cargando quiz…</p>;
  if (quiz.error instanceof ApiError && quiz.error.status === HTTP_NOT_FOUND) {
    return <GameNotFound />;
  }
  if (!quiz.data) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar el quiz. Probá de nuevo en un rato.
      </p>
    );
  }

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">
        Quiz{game.data ? `: ${game.data.name}` : ''}
      </h1>
      <QuizStep
        gameId={gameId}
        state={quiz.data}
        starting={start.isPending}
        answering={answer.isPending}
        onStart={() => start.mutate(undefined, { onError })}
        onAnswer={(position, option) => answer.mutate({ position, option }, { onError })}
      />
    </section>
  );
}

/** El quiz del juego cuyo id viene en la URL (`/juegos/[id]/quiz`). */
export function QuizRoute() {
  const { id } = useParams<{ id: string }>();
  return <QuizRunner gameId={id} />;
}
