import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators.js';
import { Role } from '../generated/prisma/client.js';
import { QuestionInputDto } from './dto/question-input.dto.js';
import { QuestionDto } from './dto/question.dto.js';
import { QuestionsService } from './questions.service.js';

@ApiTags('administración de juegos')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sin sesión.' })
@ApiForbiddenResponse({ description: 'Solo para administradores.' })
@ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
@Roles(Role.ADMIN)
@Controller('admin/games/:gameId/questions')
export class AdminQuestionsController {
  constructor(private readonly questions: QuestionsService) {}

  @Get()
  @ApiOkResponse({ type: [QuestionDto], description: 'Preguntas del juego, con la correcta.' })
  list(@Param('gameId') gameId: string): Promise<QuestionDto[]> {
    return this.questions.list(gameId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: QuestionDto, description: 'Pregunta agregada.' })
  @ApiBadRequestResponse({ description: 'Pregunta inválida.' })
  create(@Param('gameId') gameId: string, @Body() body: QuestionInputDto): Promise<QuestionDto> {
    return this.questions.create(gameId, body);
  }

  @Put(':questionId')
  @ApiOkResponse({ type: QuestionDto, description: 'Pregunta editada.' })
  @ApiBadRequestResponse({ description: 'Pregunta inválida.' })
  update(
    @Param('gameId') gameId: string,
    @Param('questionId') questionId: string,
    @Body() body: QuestionInputDto,
  ): Promise<QuestionDto> {
    return this.questions.update(gameId, questionId, body);
  }

  @Delete(':questionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Pregunta borrada.' })
  @ApiConflictResponse({ description: 'El juego quedaría con menos de 3 preguntas.' })
  remove(@Param('gameId') gameId: string, @Param('questionId') questionId: string): Promise<void> {
    return this.questions.remove(gameId, questionId);
  }
}
