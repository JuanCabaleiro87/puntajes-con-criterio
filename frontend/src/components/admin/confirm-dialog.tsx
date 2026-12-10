'use client';

import { type ReactNode, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface ConfirmDialogProps {
  /** Texto del botón que abre el diálogo y del que confirma. */
  actionLabel: string;
  title: string;
  description: ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  /** El estilo del botón que confirma: por defecto, el de una acción destructiva. */
  confirmVariant?: 'default' | 'destructive';
}

/** Un botón que pide confirmación antes de una acción sin vuelta atrás. */
export function ConfirmDialog({
  actionLabel,
  title,
  description,
  onConfirm,
  disabled,
  confirmVariant = 'destructive',
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);

  // La acción de base-nova es un botón común: hay que cerrar el diálogo a mano al confirmar.
  const confirm = () => {
    setOpen(false);
    onConfirm();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" disabled={disabled} />}>
        {actionLabel}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant={confirmVariant} onClick={confirm}>
            {actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
