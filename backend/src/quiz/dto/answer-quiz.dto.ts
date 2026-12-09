import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { QUIZ_LENGTH } from '../quiz-rules.js';

/** La respuesta a la pregunta actual. */
export class AnswerQuizDto {
  @ApiProperty({
    minimum: 1,
    maximum: QUIZ_LENGTH,
    description:
      'Posición de la pregunta que se responde: evita que un doble envío cuente para la siguiente.',
  })
  @IsInt()
  @Min(1)
  @Max(QUIZ_LENGTH)
  position!: number;

  @ApiProperty({
    minimum: 0,
    maximum: 3,
    description: 'Índice de la opción elegida, en el orden en que se mostraron.',
  })
  @IsInt()
  @Min(0)
  @Max(3)
  option!: number;
}
