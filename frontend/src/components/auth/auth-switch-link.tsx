'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

/** Enlace entre las pantallas de ingreso y registro. */
export function AuthSwitchLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-foreground underline underline-offset-4">
      {children}
    </Link>
  );
}
