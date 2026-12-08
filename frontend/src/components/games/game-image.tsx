'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface GameImageProps {
  name: string;
  src: string;
  className?: string;
}

/** La imagen del juego. Si la URL no carga, muestra el nombre en su lugar. */
export function GameImage({ name, src, className }: GameImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${name} (sin imagen)`}
        className={cn(
          'bg-muted text-muted-foreground flex items-center justify-center p-4 text-center text-sm font-medium',
          className,
        )}
      >
        {name}
      </div>
    );
  }

  return (
    // Las URLs las carga un administrador y pueden ser de cualquier dominio, así que no se
    // pueden listar de antemano como pide next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      className={cn('object-cover', className)}
      onError={() => setFailed(true)}
    />
  );
}
