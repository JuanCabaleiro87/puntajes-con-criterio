import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { AuthSwitchLink } from '@/components/auth/auth-switch-link';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = { title: 'Crear cuenta · Puntajes con criterio' };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Crear cuenta"
      description="Primero una cuenta. Después, demostrar que jugaste lo que vas a calificar."
      footer={
        <p>
          ¿Ya tenés cuenta?{' '}
          {/* Lee `?next=` de la URL, que solo se conoce al momento del request. */}
          <Suspense>
            <AuthSwitchLink href="/ingresar">Ingresá</AuthSwitchLink>
          </Suspense>
        </p>
      }
    >
      {/* RegisterForm lee `?next=` de la URL, que solo se conoce al momento del request. */}
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
