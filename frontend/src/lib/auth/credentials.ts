import { z } from 'zod';

// Las mismas reglas que valida el backend (RegisterDto): acá solo evitan un viaje a la API.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

const USERNAME_LENGTH_MESSAGE = `El usuario tiene que tener entre ${USERNAME_MIN} y ${USERNAME_MAX} caracteres.`;
const PASSWORD_LENGTH_MESSAGE = `La contraseña tiene que tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`;

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(USERNAME_MIN, USERNAME_LENGTH_MESSAGE)
    .max(USERNAME_MAX, USERNAME_LENGTH_MESSAGE)
    .regex(/^\w+$/, 'Solo se permiten letras, números y guión bajo.'),
  password: z
    .string()
    .min(PASSWORD_MIN, PASSWORD_LENGTH_MESSAGE)
    .max(PASSWORD_MAX, PASSWORD_LENGTH_MESSAGE),
});

export type RegisterInput = z.infer<typeof registerSchema>;

// El ingreso no repite las reglas del registro: solo pide que los campos no estén vacíos.
export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Ingresá tu usuario.'),
  password: z.string().min(1, 'Ingresá tu contraseña.'),
});

export type LoginInput = z.infer<typeof loginSchema>;
