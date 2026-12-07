import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../generated/prisma/client.js';

export const IS_PUBLIC_KEY = 'isPublic';

/** Abre una ruta sin sesión. Por defecto, toda ruta exige sesión. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** El usuario de la sesión, cargado desde la base en este request. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User =>
    context.switchToHttp().getRequest<Request & { user: User }>().user,
);
