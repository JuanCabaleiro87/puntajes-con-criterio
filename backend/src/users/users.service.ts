import { Injectable } from '@nestjs/common';
import { Prisma, type User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeUsername } from './username.js';

export class UsernameTakenError extends Error {
  constructor(username: string) {
    super(`El usuario ${username} ya existe.`);
  }
}

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(username: string, passwordHash: string): Promise<User> {
    const normalized = normalizeUsername(username);
    try {
      return await this.prisma.user.create({ data: { username: normalized, passwordHash } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new UsernameTakenError(normalized);
      }
      throw error;
    }
  }

  findByUsername(username: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { username: normalizeUsername(username) } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }
}
