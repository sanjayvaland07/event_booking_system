import { Test, TestingModule } from '@nestjs/testing';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UserRole } from '../generated/prisma/enums.js';

describe('AuthController', () => {
  let controller: AuthController;
  let authServiceMock: {
    register: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
  };

  const mockAuthResponse = {
    accessToken: 'jwt.token.value',
    tokenType: 'Bearer' as const,
    expiresIn: '1d',
    user: {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Alice',
      email: 'alice@example.com',
      role: UserRole.user,
      createdAt: new Date('2026-12-12T10:00:00.000Z'),
    },
  };

  beforeEach(async () => {
    authServiceMock = {
      register: vi.fn().mockResolvedValue(mockAuthResponse),
      login: vi.fn().mockResolvedValue(mockAuthResponse),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authServiceMock }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('delegates register to AuthService', async () => {
    const dto = {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    };

    const result = await controller.register(dto);

    expect(authServiceMock.register).toHaveBeenCalledWith(dto);
    expect(result).toEqual(mockAuthResponse);
  });

  it('delegates login to AuthService', async () => {
    const dto = {
      email: 'alice@example.com',
      password: 'Password123!',
    };

    const result = await controller.login(dto);

    expect(authServiceMock.login).toHaveBeenCalledWith(dto);
    expect(result).toEqual(mockAuthResponse);
  });

  it('returns current authenticated user on getProfile', () => {
    const currentUser = {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Admin User',
      email: 'admin@example.com',
      role: UserRole.admin,
      createdAt: new Date('2026-12-12T10:00:00.000Z'),
    };

    expect(controller.getProfile(currentUser)).toEqual(currentUser);
  });
});
