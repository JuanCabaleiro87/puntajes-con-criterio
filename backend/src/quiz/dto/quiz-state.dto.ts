import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const QUIZ_STATUSES = ['AVAILABLE', 'IN_PROGRESS', 'PASSED', 'COOLDOWN'] as const;
export type QuizStatusName = (typeof QUIZ_STATUSES)[number];

/** La pregunta que toca responder. Nunca dice cuál es la opción correcta. */
export class QuizQuestionDto {
  @ApiProperty({ example: 1, description: 'Posición de la pregunta en el quiz (1 a 3).' })
  position!: number;

  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: '¿Cómo se llama el protagonista?' })
  text!: string;

  @ApiProperty({
    type: [String],
    description: 'Las 4 opciones, en el orden mezclado del sorteo.',
  })
  options!: string[];
}

/** El estado del quiz del usuario en un juego. Se arma campo por campo. */
export class QuizStateDto {
  @ApiProperty({ enum: QUIZ_STATUSES, enumName: 'QuizStatus' })
  status!: QuizStatusName;

  @ApiPropertyOptional({
    type: QuizQuestionDto,
    description: 'Solo en IN_PROGRESS: la pregunta que toca responder.',
  })
  question?: QuizQuestionDto;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Solo en COOLDOWN: desde cuándo puede volver a intentarlo.',
  })
  retryAt?: string;

  @ApiPropertyOptional({
    description:
      'Solo en AVAILABLE: se descartó un quiz en curso porque borraron o editaron sus preguntas.',
  })
  questionsChanged?: boolean;
}
