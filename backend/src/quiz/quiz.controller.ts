import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { AnswerQuizDto } from './dto/answer-quiz.dto.js';
import { QuizStateDto } from './dto/quiz-state.dto.js';
import { QuizService } from './quiz.service.js';

/** El quiz exige sesión y no distingue roles: el admin lo responde como cualquiera. */
@ApiTags('quiz')
@Controller('games/:gameId/quiz')
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  @Get()
  @ApiOkResponse({ type: QuizStateDto, description: 'Estado del quiz del usuario en el juego.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  state(@CurrentUser() user: User, @Param('gameId') gameId: string): Promise<QuizStateDto> {
    return this.quiz.state(user.id, gameId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: QuizStateDto,
    description:
      'Empieza el quiz si está disponible, o devuelve el estado actual: la pregunta en curso, aprobado o en cooldown.',
  })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  start(@CurrentUser() user: User, @Param('gameId') gameId: string): Promise<QuizStateDto> {
    return this.quiz.start(user.id, gameId);
  }

  @Post('answers')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: QuizStateDto,
    description:
      'La siguiente pregunta, el quiz aprobado o el cooldown si la respuesta fue incorrecta.',
  })
  @ApiBadRequestResponse({ description: 'Posición u opción inválidas.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  @ApiConflictResponse({
    description:
      'No hay un quiz en curso, o esa no es la pregunta actual (por ejemplo, un doble envío).',
  })
  answer(
    @CurrentUser() user: User,
    @Param('gameId') gameId: string,
    @Body() input: AnswerQuizDto,
  ): Promise<QuizStateDto> {
    return this.quiz.answer(user.id, gameId, input);
  }
}
