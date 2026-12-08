import { describe, expect, it } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { isRecordNotFound, isUniqueViolation } from './prisma-errors.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('error de prueba', { code, clientVersion: 'test' });

describe('errores de Prisma', () => {
  it('reconoce el choque con un índice único (P2002)', () => {
    expect(isUniqueViolation(prismaError('P2002'))).toBe(true);
    expect(isUniqueViolation(prismaError('P2025'))).toBe(false);
  });

  it('reconoce la fila inexistente en un update o delete (P2025)', () => {
    expect(isRecordNotFound(prismaError('P2025'))).toBe(true);
    expect(isRecordNotFound(prismaError('P2002'))).toBe(false);
  });

  it('deja pasar los errores que no son de Prisma', () => {
    const error = new Error('P2002');

    expect(isUniqueViolation(error)).toBe(false);
    expect(isRecordNotFound(error)).toBe(false);
  });
});
