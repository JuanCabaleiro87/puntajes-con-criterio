import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { User } from '../generated/prisma/client.js';
import { UserDto } from '../users/user.dto.js';
import { AuthService } from './auth.service.js';
import { CurrentUser, Public } from './decorators.js';
import { LoginDto, RegisterDto } from './dto/credentials.dto.js';
import { clearSessionCookie, setSessionCookie } from './session-cookie.js';
import { LOGIN_ATTEMPTS_PER_MINUTE, LOGIN_THROTTLE_WINDOW_MS } from './session.constants.js';

@ApiTags('autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: UserDto, description: 'Cuenta creada; la sesión queda iniciada.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos.' })
  @ApiConflictResponse({ description: 'El nombre de usuario ya está en uso.' })
  @ApiTooManyRequestsResponse({ description: 'Demasiados requests; esperá un minuto.' })
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    return this.startSession(await this.auth.register(body), response);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: LOGIN_ATTEMPTS_PER_MINUTE, ttl: LOGIN_THROTTLE_WINDOW_MS } })
  @ApiOkResponse({ type: UserDto, description: 'Sesión iniciada.' })
  @ApiBadRequestResponse({ description: 'Faltan el usuario o la contraseña.' })
  @ApiUnauthorizedResponse({ description: 'Usuario o contraseña incorrectos.' })
  @ApiTooManyRequestsResponse({ description: 'Demasiados intentos; esperá un minuto.' })
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    return this.startSession(await this.auth.login(body), response);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth()
  @ApiNoContentResponse({ description: 'Sesión cerrada; se borra la cookie.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  logout(@Res({ passthrough: true }) response: Response): void {
    clearSessionCookie(response);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOkResponse({ type: UserDto, description: 'Usuario de la sesión, leído de la base.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión o con la sesión vencida.' })
  me(@CurrentUser() user: User): UserDto {
    return UserDto.from(user);
  }

  private async startSession(user: User, response: Response): Promise<UserDto> {
    setSessionCookie(response, await this.auth.issueSessionToken(user));
    return UserDto.from(user);
  }
}
