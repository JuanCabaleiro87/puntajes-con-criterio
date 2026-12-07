import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';
import { normalizeUsername } from '../../users/username.js';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const PASSWORD_MIN_LENGTH = 8;
/** Tope para que nadie mande contraseñas enormes y fuerce hashes caros. */
export const PASSWORD_MAX_LENGTH = 72;

const normalize = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? normalizeUsername(value) : value;

/** Datos para iniciar sesión. Sin reglas de formato: cualquier dato incorrecto es un 401 genérico. */
export class LoginDto {
  @ApiProperty({ example: 'juan_99' })
  @IsString({ message: 'El usuario tiene que ser texto.' })
  @IsNotEmpty({ message: 'Ingresá tu usuario.' })
  username!: string;

  @ApiProperty()
  @IsString({ message: 'La contraseña tiene que ser texto.' })
  @IsNotEmpty({ message: 'Ingresá tu contraseña.' })
  password!: string;
}

/** Datos para registrarse. Mandar cualquier otro campo (como `role`) es un 400. */
export class RegisterDto {
  @ApiProperty({
    example: 'juan_99',
    minLength: USERNAME_MIN_LENGTH,
    maxLength: USERNAME_MAX_LENGTH,
    pattern: '^[a-zA-Z0-9_]+$',
  })
  @Transform(normalize)
  @IsString({ message: 'El usuario tiene que ser texto.' })
  @Length(USERNAME_MIN_LENGTH, USERNAME_MAX_LENGTH, {
    message: `El usuario tiene que tener entre ${USERNAME_MIN_LENGTH} y ${USERNAME_MAX_LENGTH} caracteres.`,
  })
  @Matches(/^[a-z0-9_]+$/, {
    message: 'El usuario solo puede tener letras, números y guión bajo.',
  })
  username!: string;

  @ApiProperty({ minLength: PASSWORD_MIN_LENGTH, maxLength: PASSWORD_MAX_LENGTH })
  @IsString({ message: 'La contraseña tiene que ser texto.' })
  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, {
    message: `La contraseña tiene que tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} caracteres.`,
  })
  password!: string;
}
