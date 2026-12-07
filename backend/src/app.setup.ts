import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { SESSION_COOKIE_NAME } from './auth/session.constants.js';

const API_PREFIX = 'api';

/** Configuración compartida por main.ts y los tests e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.use(helmet());
  app.use(cookieParser());
  // whitelist + forbidNonWhitelisted: un campo que el DTO no declara (como `role`) es un 400.
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  SwaggerModule.setup(`${API_PREFIX}/docs`, app, () => createOpenApiDocument(app));
}

/** Documento OpenAPI de la app ya configurada. Lo sirve Swagger y lo exporta `openapi:export`. */
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Puntajes con criterio')
    .setDescription('API para calificar videojuegos después de demostrar que los jugaste.')
    .setVersion('0.1.0')
    // El nombre de esquema 'cookie' es el que usa @ApiCookieAuth() por defecto.
    .addCookieAuth(SESSION_COOKIE_NAME, { type: 'apiKey', in: 'cookie' }, 'cookie')
    .build();
  return SwaggerModule.createDocument(app, config);
}
