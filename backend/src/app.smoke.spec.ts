import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';

/**
 * Test de humo: valida que el grafo de inyección de dependencias de todos
 * los módulos esté correctamente cableado y que Render pueda consultar
 * la ruta de salud sin realizar consultas a una base de datos real.
 */
describe('AppModule (dependency wiring)', () => {
  let app: INestApplication | undefined;

  afterEach(async () => {
    if (app) {
      await app.close();
      app = undefined;
    }
  });

  it('serves the uncached health endpoint with every module bound', async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: jest.fn().mockResolvedValue(undefined),
        $disconnect: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');

    const response = await fetch(`${await app.getUrl()}/api/health`);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({ status: 'ok' });

    const protectedResponse = await fetch(`${await app.getUrl()}/api/auth/session`);
    expect(protectedResponse.status).toBe(401);
  });
});
