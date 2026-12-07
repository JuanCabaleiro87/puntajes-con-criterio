'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { api } from '@/api/client';
import {
  ApiError,
  HTTP_TOO_MANY_REQUESTS,
  HTTP_UNAUTHORIZED,
  TOO_MANY_REQUESTS_MESSAGE,
  UNEXPECTED_ERROR_MESSAGE,
} from '@/api/errors';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { type LoginInput, loginSchema } from '@/lib/auth/credentials';
import { safeNextPath } from '@/lib/auth/redirect';

const ERROR_MESSAGES: Record<number, string> = {
  [HTTP_UNAUTHORIZED]: 'Usuario o contraseña incorrectos.',
  [HTTP_TOO_MANY_REQUESTS]: TOO_MANY_REQUESTS_MESSAGE,
};

async function logIn(body: LoginInput) {
  const { data, response } = await api.POST('/api/auth/login', { body });
  if (!data) throw new ApiError(response.status);
  return data;
}

/** Formulario de ingreso: al entrar vuelve a la página de `next`, si es una ruta propia. */
export function LoginForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get('next'));
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });
  const { errors } = form.formState;

  const signIn = useMutation({
    mutationFn: logIn,
    onSuccess: () => {
      router.push(next);
      router.refresh();
    },
    onError: (error) => {
      const known = error instanceof ApiError ? ERROR_MESSAGES[error.status] : undefined;
      form.setError('root', { message: known ?? UNEXPECTED_ERROR_MESSAGE });
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => signIn.mutate(values))}>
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
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register('password')}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        <FieldError errors={[errors.root]} />
        <Button type="submit" disabled={signIn.isPending}>
          Ingresar
        </Button>
      </FieldGroup>
    </form>
  );
}
