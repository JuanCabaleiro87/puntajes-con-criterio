import { plainToInstance } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, MinLength, validateSync } from 'class-validator';

/** HS256 necesita una clave de al menos 256 bits. */
export const JWT_SECRET_MIN_LENGTH = 32;

const NODE_ENVS = ['development', 'production', 'test'] as const;

export class Env {
  @IsIn(NODE_ENVS)
  NODE_ENV: (typeof NODE_ENVS)[number] = 'development';

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @MinLength(JWT_SECRET_MIN_LENGTH)
  JWT_SECRET!: string;
}

/** Valida el entorno al arrancar: si algo falta, la app no inicia y dice qué variable revisar. */
export function validateEnv(config: Record<string, unknown>): Env {
  const env = plainToInstance(Env, config);
  const errors = validateSync(env);

  if (errors.length > 0) {
    const details = errors
      .map((error) => `${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`)
      .join('; ');
    throw new Error(`Configuración inválida. ${details}`);
  }

  return env;
}
