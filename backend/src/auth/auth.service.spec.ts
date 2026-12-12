import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserRole } from '../generated/prisma/enums.js';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: {
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let jwtServiceMock: {
    signAsync: ReturnType<typeof vi.fn>;
  };
  let configServiceMock: {
    get: ReturnType<typeof vi.fn>;
  };

  const now = new Date('2026-12-12T10:00:00.000Z');

  beforeEach(async () => {
    prismaMock = {
      user: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    };
    jwtServiceMock = {
      signAsync: vi.fn().mockResolvedValue('signed.jwt.token'),
    };
    configServiceMock = {
      get: vi.fn().mockReturnValue('1d'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock },
        { provide: ConfigService, useValue: configServiceMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('registers a new user with role "user", hashes password, and returns token + sanitized user', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash: 'hashed-password',
        role: UserRole.user,
        createdAt: now,
      });

      const result = await service.register({
        name: '  Alice  ',
        email: '  Alice@Example.com ',
        password: 'Password123!',
      });

      expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
        where: {
          email: { equals: 'alice@example.com', mode: 'insensitive' },
        },
        select: { id: true },
      });

      const createCallArg = prismaMock.user.create.mock.calls[0][0];
      expect(createCallArg.data.name).toBe('Alice');
      expect(createCallArg.data.email).toBe('alice@example.com');
      expect(createCallArg.data.role).toBe(UserRole.user);
      expect(createCallArg.data.passwordHash).not.toBe('Password123!');
      expect(
        await bcrypt.compare('Password123!', createCallArg.data.passwordHash),
      ).toBe(true);

      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({
        sub: '11111111-1111-1111-1111-111111111111',
        email: 'alice@example.com',
        role: UserRole.user,
      });

      expect(result).toEqual({
        accessToken: 'signed.jwt.token',
        tokenType: 'Bearer',
        expiresIn: '1d',
        user: {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Alice',
          email: 'alice@example.com',
          role: UserRole.user,
          createdAt: now,
        },
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('throws ConflictException when email already exists (case-insensitive)', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
      });

      await expect(
        service.register({
          name: 'Alice',
          email: 'ALICE@example.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('logs in a regular user and returns JWT with role "user"', async () => {
      const passwordHash = await bcrypt.hash('UserPass123!', 10);
      prismaMock.user.findFirst.mockResolvedValue({
        id: '22222222-2222-2222-2222-222222222222',
        name: 'Bob',
        email: 'bob@example.com',
        passwordHash,
        role: UserRole.user,
        createdAt: now,
      });

      const result = await service.login({
        email: '  BOB@Example.com ',
        password: 'UserPass123!',
      });

      expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
        where: {
          email: { equals: 'bob@example.com', mode: 'insensitive' },
        },
      });
      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({
        sub: '22222222-2222-2222-2222-222222222222',
        email: 'bob@example.com',
        role: UserRole.user,
      });
      expect(result).toEqual({
        accessToken: 'signed.jwt.token',
        tokenType: 'Bearer',
        expiresIn: '1d',
        user: {
          id: '22222222-2222-2222-2222-222222222222',
          name: 'Bob',
          email: 'bob@example.com',
          role: UserRole.user,
          createdAt: now,
        },
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('logs in an admin user and returns JWT with role "admin"', async () => {
      const passwordHash = await bcrypt.hash('AdminPass123!', 10);
      prismaMock.user.findFirst.mockResolvedValue({
        id: '33333333-3333-3333-3333-333333333333',
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: UserRole.admin,
        createdAt: now,
      });

      const result = await service.login({
        email: 'admin@example.com',
        password: 'AdminPass123!',
      });

      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({
        sub: '33333333-3333-3333-3333-333333333333',
        email: 'admin@example.com',
        role: UserRole.admin,
      });
      expect(result.user.role).toBe(UserRole.admin);
      expect(result.tokenType).toBe('Bearer');
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('throws UnauthorizedException when user is not found', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'missing@example.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when password is incorrect', async () => {
      const passwordHash = await bcrypt.hash('CorrectPass123!', 10);
      prismaMock.user.findFirst.mockResolvedValue({
        id: '44444444-4444-4444-4444-444444444444',
        name: 'Charlie',
        email: 'charlie@example.com',
        passwordHash,
        role: UserRole.user,
        createdAt: now,
      });

      await expect(
        service.login({
          email: 'charlie@example.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
    });
  });
});
