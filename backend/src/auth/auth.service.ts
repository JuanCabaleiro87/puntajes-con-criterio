import { ConflictException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../generated/prisma/client.js';
import { UsernameTakenError, UsersService } from '../users/users.service.js';
import type { RegisterDto } from './dto/credentials.dto.js';
import { PasswordHasher } from './password-hasher.js';

/** Lo que va firmado en el JWT. El rol está solo para que el frontend redirija sin llamar a la API. */
export interface SessionPayload {
  sub: string;
  role: User['role'];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  async register({ username, password }: RegisterDto): Promise<User> {
    const passwordHash = await this.hasher.hash(password);
    try {
      return await this.users.create(username, passwordHash);
    } catch (error) {
      if (error instanceof UsernameTakenError) {
        throw new ConflictException('Ese nombre de usuario ya está en uso.');
      }
      throw error;
    }
  }

  issueSessionToken(user: Pick<User, 'id' | 'role'>): Promise<string> {
    const payload: SessionPayload = { sub: user.id, role: user.role };
    return this.jwt.signAsync(payload);
  }
}
