'use client';

import { useParams } from 'next/navigation';
import { EditGameForm } from './edit-game-form';
import { QuestionBank } from './question-bank';

/** La edición del juego cuyo id viene en la URL (`/admin/juegos/[id]`): datos y preguntas. */
export function EditGameRoute() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <EditGameForm id={id} />
      <QuestionBank gameId={id} />
    </>
  );
}
