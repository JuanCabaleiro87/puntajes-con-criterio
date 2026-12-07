import { Body, Controller, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { UserDto } from '../users/user.dto.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/credentials.dto.js';
import { setSessionCookie } from './session-cookie.js';

@ApiTags('autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: UserDto, description: 'Cuenta creada; la sesión queda iniciada.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos.' })
  @ApiConflictResponse({ description: 'El nombre de usuario ya está en uso.' })
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    const user = await this.auth.register(body);
    setSessionCookie(response, await this.auth.issueSessionToken(user));
    return UserDto.from(user);
  }
}
