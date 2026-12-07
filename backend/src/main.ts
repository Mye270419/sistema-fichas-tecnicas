import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { isOriginAllowed, resolveAllowedOrigins } from './config/cors.config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

const DEFAULT_PORT = 3001;
const DEFAULT_API_PREFIX = 'api';
const DEVELOPMENT_ENVIRONMENT = 'development';

function logBootstrapConfiguration(apiPrefix: string, allowedOrigins: string[]): void {
  console.log(`[bootstrap] CORS permitido: ${allowedOrigins.join(', ')}`);
  if (process.env.NODE_ENV !== DEVELOPMENT_ENVIRONMENT && allowedOrigins.length <= 2) {
    console.warn(
      '[bootstrap] ADVERTENCIA: FRONTEND_URL parece no estar configurado; ' +
        'el navegador del frontend será bloqueado por CORS.',
    );
  }
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  const apiPrefix = process.env.API_PREFIX ?? DEFAULT_API_PREFIX;
  app.setGlobalPrefix(apiPrefix);

  const allowedOrigins = resolveAllowedOrigins(process.env.FRONTEND_URL ?? '');
  app.enableCors({
    origin: (origin, callback) => callback(null, isOriginAllowed(origin, allowedOrigins)),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });
  logBootstrapConfiguration(apiPrefix, allowedOrigins);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  await app.listen(port, process.env.HOST ?? '0.0.0.0');
  console.log(`[bootstrap] API escuchando en http://localhost:${port}/${apiPrefix}`);
}

void bootstrap();
