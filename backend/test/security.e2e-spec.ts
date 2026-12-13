import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('Security hardening (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sets Helmet security headers and hides X-Powered-By', async () => {
    const res = await request(app.getHttpServer()).get('/api/test').expect(200);

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('restricts CORS to configured origins', async () => {
    const allowedRes = await request(app.getHttpServer())
      .get('/api/test')
      .set('Origin', 'http://localhost:5173')
      .expect(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const blockedRes = await request(app.getHttpServer())
      .get('/api/test')
      .set('Origin', 'https://evil.example.com')
      .expect(200);
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces strict rate limiting on POST /api/auth/login (429 after 10 attempts)', async () => {
    for (let i = 0; i < 10; i++) {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('X-Forwarded-For', '203.0.113.99')
        .send({ email: 'missing@example.com', password: 'WrongPassword1!' })
        .expect(401);
    }

    const throttled = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.99')
      .send({ email: 'missing@example.com', password: 'WrongPassword1!' })
      .expect(429);

    expect(throttled.body.statusCode).toBe(429);

    // A different client IP behind the proxy is not blocked
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.42')
      .send({ email: 'missing@example.com', password: 'WrongPassword1!' })
      .expect(401);
  });
});
