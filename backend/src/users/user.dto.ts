import { ApiProperty } from '@nestjs/swagger';
import { Role, type User } from '../generated/prisma/client.js';

/** Lo que la API expone de un usuario: nunca el hash de la contraseña. */
export class UserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'juan_99' })
  username!: string;

  @ApiProperty({ enum: Role, enumName: 'Role' })
  role!: Role;

  static from(user: Pick<User, 'id' | 'username' | 'role'>): UserDto {
    return { id: user.id, username: user.username, role: user.role };
  }
}
