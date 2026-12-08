'use client';

import { useParams } from 'next/navigation';
import { EditGameForm } from './edit-game-form';

/** La edición del juego cuyo id viene en la URL (`/admin/juegos/[id]`). */
export function EditGameRoute() {
  const { id } = useParams<{ id: string }>();
  return <EditGameForm id={id} />;
}
