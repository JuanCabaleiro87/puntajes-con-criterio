import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';

// Los listados son fijos (los carga el seed): no hace falta volver a pedirlos.
const FIXED = { staleTime: Number.POSITIVE_INFINITY } as const;

export function useGenres() {
  return useQuery({
    queryKey: ['genres'],
    queryFn: async () => {
      const { data, response } = await api.GET('/api/admin/genres');
      if (!data) throw new ApiError(response.status);
      return data;
    },
    ...FIXED,
  });
}

export function usePlatforms() {
  return useQuery({
    queryKey: ['platforms'],
    queryFn: async () => {
      const { data, response } = await api.GET('/api/admin/platforms');
      if (!data) throw new ApiError(response.status);
      return data;
    },
    ...FIXED,
  });
}
