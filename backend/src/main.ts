import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { resolveAllowedOrigins } from './config/cors.config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

const DEFAULT_PORT = 3001;
const DEFAULT_API_PREFIX = 'api';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  const apiPrefix = process.env.API_PREFIX ?? DEFAULT_API_PREFIX;
  app.setGlobalPrefix(apiPrefix);

  const frontendUrl = process.env.FRONTEND_URL ?? '';
  app.enableCors({
    origin: resolveAllowedOrigins(frontendUrl),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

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
  await app.listen(port);
  console.log(`[bootstrap] API escuchando en http://localhost:${port}/${apiPrefix}`);
}

void bootstrap();
