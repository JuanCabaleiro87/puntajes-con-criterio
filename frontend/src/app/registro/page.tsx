import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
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
          <Link href="/ingresar" className="text-foreground underline underline-offset-4">
            Ingresá
          </Link>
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
