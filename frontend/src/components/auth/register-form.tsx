'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { type RegisterInput, registerSchema } from '@/lib/auth/credentials';

async function createAccount(body: RegisterInput) {
  const { data, response } = await api.POST('/api/auth/register', { body });
  if (!data) throw new ApiError(response.status);
  return data;
}

/** Formulario de registro: valida antes de enviar y muestra los errores de la API. */
export function RegisterForm() {
  const router = useRouter();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', password: '' },
  });
  const { errors } = form.formState;

  const signUp = useMutation({
    mutationFn: createAccount,
    onSuccess: () => {
      router.push('/');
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
        <Field data-invalid={!!errors.username}>
          <FieldLabel htmlFor="username">Usuario</FieldLabel>
          <Input
            id="username"
            autoComplete="username"
            aria-invalid={!!errors.username}
            {...form.register('username')}
          />
          <FieldError errors={[errors.username]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register('password')}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        <FieldError errors={[errors.root]} />
        <Button type="submit" disabled={signUp.isPending}>
          Crear cuenta
        </Button>
      </FieldGroup>
    </form>
  );
}
