import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** Reemplaza el contenido de un campo pegando el texto: más rápido que tipear letra por letra. */
export async function fill(user: UserEvent, field: HTMLElement, value: string) {
  await user.clear(field);
  if (value) {
    await user.click(field);
    await user.paste(value);
  }
}

export interface QuestionInput {
  text: string;
  options: [string, string, string, string];
  correctOption: number;
}

/** Completa el bloque de una pregunta, identificado por su título (por ejemplo "Pregunta 2"). */
export async function fillQuestion(user: UserEvent, title: string, question: QuestionInput) {
  const block = within(screen.getByRole('group', { name: title }));
  await fill(user, block.getByLabelText('Pregunta'), question.text);
  for (const [index, option] of question.options.entries()) {
    await fill(user, block.getByLabelText(`Opción ${index + 1}`), option);
  }
  await user.click(
    block.getByRole('radio', { name: `Opción ${question.correctOption + 1} es la correcta` }),
  );
}
