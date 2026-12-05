import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';

/**
 * E2E требует доступную MongoDB (MONGO_URI). Без неё набор пропускается,
 * чтобы `npm run test:e2e` не падал на машине без базы.
 */
const describeE2E = process.env.MONGO_URI ? describe : describe.skip;

describeE2E('App (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('/api/v1/health (GET) отвечает ok', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect((response.body as { status?: string }).status).toBe('ok');
  });
});
