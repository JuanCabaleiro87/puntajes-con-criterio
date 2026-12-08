import { ApiProperty } from '@nestjs/swagger';
import type { Question } from '../../generated/prisma/client.js';
import { QuestionInputDto } from './question-input.dto.js';

/** Una pregunta con la opción correcta: solo la ven los administradores. */
export class QuestionDto extends QuestionInputDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  static from(question: Question): QuestionDto {
    return {
      id: question.id,
      text: question.text,
      options: question.options,
      correctOption: question.correctOption,
    };
  }
}
