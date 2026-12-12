import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { UserRole } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const testUserEmail = 'e2e-user@example.com';
  const testAdminEmail = 'e2e-admin@example.com';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: {
        email: { in: [testUserEmail, testAdminEmail] },
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: {
        email: { in: [testUserEmail, testAdminEmail] },
      },
    });
    await app.close();
  });

  it('POST /api/auth/register creates a standard user and returns a Bearer JWT', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'E2E User',
        email: 'E2E-User@Example.com',
        password: 'Password123!',
      })
      .expect(201);

    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBe('1d');
    expect(typeof response.body.accessToken).toBe('string');
    expect(response.body.user).toMatchObject({
      name: 'E2E User',
      email: testUserEmail,
      role: UserRole.user,
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');

    const decoded = jwtService.verify(response.body.accessToken);
    expect(decoded.role).toBe(UserRole.user);
    expect(decoded.email).toBe(testUserEmail);
  });

  it('POST /api/auth/register rejects client-supplied role field', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Sneaky User',
        email: testUserEmail,
        password: 'Password123!',
        role: 'admin',
      })
      .expect(400);
  });

  it('POST /api/auth/register returns 409 on duplicate email (case-insensitive)', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'First User',
        email: testUserEmail,
        password: 'Password123!',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Second User',
        email: 'E2E-USER@EXAMPLE.COM',
        password: 'Password123!',
      })
      .expect(409);
  });

  it('POST /api/auth/login authenticates both user and admin accounts', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: testUserEmail,
        password: 'UserPass123!',
      })
      .expect(201);

    const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: testAdminEmail,
        passwordHash: adminPasswordHash,
        role: UserRole.admin,
      },
    });

    const userLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: testUserEmail,
        password: 'UserPass123!',
      })
      .expect(200);

    expect(userLogin.body.user.role).toBe(UserRole.user);
    expect(jwtService.verify(userLogin.body.accessToken).role).toBe(UserRole.user);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: testAdminEmail,
        password: 'AdminPass123!',
      })
      .expect(200);

    expect(adminLogin.body.user.role).toBe(UserRole.admin);
    expect(adminLogin.body.user).not.toHaveProperty('passwordHash');
    expect(jwtService.verify(adminLogin.body.accessToken).role).toBe(
      UserRole.admin,
    );

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.email).toBe(testAdminEmail);
        expect(res.body.role).toBe(UserRole.admin);
      });
  });

  it('POST /api/auth/login returns 401 for wrong password and GET /api/auth/me requires token', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: testUserEmail,
        password: 'WrongPassword!',
      })
      .expect(401);

    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });
});
