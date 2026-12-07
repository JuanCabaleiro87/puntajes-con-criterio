import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordHasher {
  /**
   * Hash de una contraseña al azar. Se verifica contra él cuando el usuario no existe,
   * para que el login tarde lo mismo y no revele qué usuarios están registrados.
   */
  private readonly decoyHash = argon2.hash(crypto.randomUUID());

  hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  async verify(password: string, hash: string | undefined): Promise<boolean> {
    if (hash === undefined) {
      await argon2.verify(await this.decoyHash, password);
      return false;
    }
    return argon2.verify(hash, password);
  }
}
