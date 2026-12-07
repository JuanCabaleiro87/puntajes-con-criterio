import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = { title: 'Ingresar · Puntajes con criterio' };

export default function LoginPage() {
  return (
    <AuthCard
      title="Ingresar"
      description="Volviste. ¿Terminaste ese juego?"
      footer={
        <p>
          ¿No tenés cuenta?{' '}
          <Link href="/registro" className="text-foreground underline underline-offset-4">
            Creá una
          </Link>
        </p>
      }
    >
      {/* LoginForm lee `?next=` de la URL, que solo se conoce al momento del request. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
