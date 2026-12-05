import type { INestApplication } from '@nestjs/common';

/** Configuración compartida por main.ts y los tests e2e. */
export function configureApp(_app: INestApplication): void {}
