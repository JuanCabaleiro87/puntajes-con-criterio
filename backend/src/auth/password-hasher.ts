import { Injectable } from '@nestjs/common';

@Injectable()
export class PasswordHasher {
  hash(_password: string): Promise<string> {
    return Promise.reject(new Error('Sin implementar'));
  }

  verify(_password: string, _hash: string | undefined): Promise<boolean> {
    return Promise.reject(new Error('Sin implementar'));
  }
}
