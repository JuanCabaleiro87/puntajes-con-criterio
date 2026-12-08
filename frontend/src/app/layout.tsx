import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { QueryProvider } from '@/components/query-provider';
import { SiteHeader } from '@/components/site-header';
import { ToastProvider } from '@/components/toaster';
import { cn } from '@/lib/utils';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Puntajes con criterio',
  description: 'Calificá videojuegos de 1 a 100, pero primero demostrá que los jugaste.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={cn('font-sans', geist.variable)}>
      <body>
        <QueryProvider>
          <ToastProvider>
            <SiteHeader />
            {children}
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
