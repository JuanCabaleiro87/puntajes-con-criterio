import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';

export const questionsQueryKey = (gameId: string) => ['questions', gameId] as const;

/** Las preguntas de un juego con la correcta: solo para administradores. */
export function useQuestions(gameId: string) {
  return useQuery({
    queryKey: questionsQueryKey(gameId),
    queryFn: async () => {
      const { data, response } = await api.GET('/api/admin/games/{gameId}/questions', {
        params: { path: { gameId } },
      });
      if (!data) throw new ApiError(response.status);
      return data;
    },
  });
}
