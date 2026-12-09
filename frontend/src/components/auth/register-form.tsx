'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { api } from '@/api/client';
import {
  ApiError,
  HTTP_CONFLICT,
  HTTP_TOO_MANY_REQUESTS,
  TOO_MANY_REQUESTS_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
} from '@/api/errors';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { type RegisterInput, registerSchema } from '@/lib/auth/credentials';
import { safeNextPath } from '@/lib/auth/redirect';
import { SESSION_QUERY_KEY } from '@/lib/auth/use-session';
import { CredentialFields } from './credential-fields';

async function createAccount(body: RegisterInput) {
  const { data, response } = await api.POST('/api/auth/register', { body });
  if (!data) throw new ApiError(response.status);
  return data;
}

/**
 * Formulario de registro: valida antes de enviar y muestra los errores de la API. Al crear la
 * cuenta vuelve a la página de `next`, si es una ruta propia.
 */
export function RegisterForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get('next'));
  const queryClient = useQueryClient();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', password: '' },
  });
  const { errors } = form.formState;

  const signUp = useMutation({
    mutationFn: createAccount,
    onSuccess: (user) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, user);
      router.push(next);
      router.refresh();
    },
    onError: (error) => {
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === HTTP_CONFLICT) {
        form.setError('username', { message: 'Ese nombre de usuario ya está en uso.' });
      } else {
        form.setError('root', {
          message:
            status === HTTP_TOO_MANY_REQUESTS
              ? TOO_MANY_REQUESTS_MESSAGE
              : UNEXPECTED_ERROR_MESSAGE,
        });
      }
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => signUp.mutate(values))}>
      <FieldGroup>
        <CredentialFields form={form} passwordAutoComplete="new-password" />
        <FieldError errors={[errors.root]} />
        <Button type="submit" disabled={signUp.isPending}>
          Crear cuenta
        </Button>
      </FieldGroup>
    </form>
  );
}
