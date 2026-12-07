import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { User } from '../generated/prisma/client.js';
import { UsersService } from '../users/users.service.js';
import type { SessionPayload } from './auth.service.js';
import { SESSION_COOKIE_NAME } from './session.constants.js';

const fromSessionCookie = (request: Request): string | null => {
  const cookies = request.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[SESSION_COOKIE_NAME] ?? null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([fromSessionCookie]),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  /** Carga el usuario en cada request: si se borró o cambió de rol, se aplica al instante. */
  async validate(payload: SessionPayload): Promise<User> {
    const user = await this.users.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Tu sesión ya no es válida. Volvé a ingresar.');
    }
    return user;
  }
}
