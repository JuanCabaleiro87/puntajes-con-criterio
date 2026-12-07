import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Role, User } from '../generated/prisma/client.js';
import { ROLES_KEY } from './decorators.js';

/**
 * Corre después de JwtAuthGuard: el usuario del request ya viene de la base,
 * así que un cambio de rol se aplica en el siguiente request sin esperar al token.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true;

    const { user } = context.switchToHttp().getRequest<Request & { user?: User }>();
    return user !== undefined && roles.includes(user.role);
  }
}
