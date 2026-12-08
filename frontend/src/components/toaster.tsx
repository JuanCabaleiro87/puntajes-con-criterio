'use client';

import { Toast } from '@base-ui/react/toast';
import type { ReactNode } from 'react';

/** Los avisos visibles, abajo a la derecha. Se cierran solos a los pocos segundos. */
function ToastList() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="bg-popover text-popover-foreground rounded-lg border p-4 shadow-lg"
          >
            <Toast.Content className="flex items-start justify-between gap-2">
              <div>
                <Toast.Title className="text-sm font-semibold" />
                <Toast.Description className="text-muted-foreground text-sm" />
              </div>
              <Toast.Close aria-label="Cerrar aviso" className="text-muted-foreground text-sm">
                ✕
              </Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

/** Habilita `useToast()` en toda la app y muestra los avisos. */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <ToastList />
    </Toast.Provider>
  );
}

/** Para mostrar un aviso: `useToast().add({ title, description })`. */
export const useToast = Toast.useToastManager;
