import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RolesGuard } from './roles.guard.js';
import { UserRole } from '../../generated/prisma/enums.js';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const createMockContext = (user?: { role: UserRole }): ExecutionContext =>
    ({
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when no roles metadata is defined', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockContext({ role: UserRole.user });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows access when user has required role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.admin]);
    const context = createMockContext({ role: UserRole.admin });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException when user lacks required role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.admin]);
    const context = createMockContext({ role: UserRole.user });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when user is missing on request', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.user]);
    const context = createMockContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
