import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

const API_PREFIX = 'api';

/** Configuración compartida por main.ts y los tests e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.use(helmet());

  const config = new DocumentBuilder()
    .setTitle('Puntajes con criterio')
    .setDescription('API para calificar videojuegos después de demostrar que los jugaste.')
    .setVersion('0.1.0')
    .build();
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, () => SwaggerModule.createDocument(app, config));
}
