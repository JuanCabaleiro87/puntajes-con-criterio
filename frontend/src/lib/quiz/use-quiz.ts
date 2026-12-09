import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { components } from '@/api/schema';

export type QuizState = components['schemas']['QuizStateDto'];
export type QuizQuestion = components['schemas']['QuizQuestionDto'];
export type QuizAnswer = components['schemas']['AnswerQuizDto'];

export const quizQueryKey = (gameId: string) => ['quiz', gameId] as const;

/** El estado del quiz del usuario en un juego. Solo se pide con sesión (`enabled`). */
export function useQuizState(gameId: string, enabled = true) {
  return useQuery({
    queryKey: quizQueryKey(gameId),
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET('/api/games/{gameId}/quiz', {
        params: { path: { gameId } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

/** Empieza o retoma el quiz. La respuesta reemplaza el estado guardado en la caché. */
export function useStartQuiz(gameId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error, response } = await api.POST('/api/games/{gameId}/quiz', {
        params: { path: { gameId } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSuccess: (state) => queryClient.setQueryData(quizQueryKey(gameId), state),
  });
}

/** Responde la pregunta actual. La respuesta reemplaza el estado guardado en la caché. */
export function useAnswerQuiz(gameId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: QuizAnswer) => {
      const { data, error, response } = await api.POST('/api/games/{gameId}/quiz/answers', {
        params: { path: { gameId } },
        body,
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSuccess: (state) => queryClient.setQueryData(quizQueryKey(gameId), state),
  });
}
