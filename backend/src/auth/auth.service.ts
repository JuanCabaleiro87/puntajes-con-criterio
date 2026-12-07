import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../generated/prisma/client.js';
import { UsernameTakenError, UsersService } from '../users/users.service.js';
import type { LoginDto, RegisterDto } from './dto/credentials.dto.js';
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

  /**
   * Siempre verifica un hash (el de relleno si el usuario no existe) antes de decidir,
   * para que la respuesta tarde lo mismo y no revele qué usuarios están registrados.
   */
  async login({ username, password }: LoginDto): Promise<User> {
    const user = await this.users.findByUsername(username);
    const isValid = await this.hasher.verify(password, user?.passwordHash);
    if (!user || !isValid) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }
    return user;
  }

  issueSessionToken(user: Pick<User, 'id' | 'role'>): Promise<string> {
    const payload: SessionPayload = { sub: user.id, role: user.role };
    return this.jwt.signAsync(payload);
  }
}
