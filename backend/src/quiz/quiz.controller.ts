import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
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
}
