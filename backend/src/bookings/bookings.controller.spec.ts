import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingStatus, UserRole } from '../generated/prisma/enums.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsController', () => {
  let controller: BookingsController;
  let bookingsServiceMock: {
    bookTickets: ReturnType<typeof vi.fn>;
    findMyBookings: ReturnType<typeof vi.fn>;
    cancelBooking: ReturnType<typeof vi.fn>;
  };

  const currentUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    name: 'Alice',
    email: 'alice@example.com',
    role: UserRole.user,
    createdAt: new Date('2026-12-12T10:00:00.000Z'),
  };

  const mockBooking = {
    id: '99999999-9999-9999-9999-999999999999',
    userId: currentUser.id,
    eventId: '11111111-1111-1111-1111-111111111111',
    tickets: 2,
    unitPrice: 50,
    totalPrice: 100,
    status: BookingStatus.confirmed,
    bookedAt: new Date('2026-12-12T10:00:00.000Z'),
    cancelledAt: null,
  };

  const paginatedBookings = {
    items: [mockBooking],
    meta: {
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  beforeEach(async () => {
    bookingsServiceMock = {
      bookTickets: vi.fn().mockResolvedValue(mockBooking),
      findMyBookings: vi.fn().mockResolvedValue(paginatedBookings),
      cancelBooking: vi
        .fn()
        .mockResolvedValue({ ...mockBooking, status: BookingStatus.cancelled }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookingsController],
      providers: [{ provide: BookingsService, useValue: bookingsServiceMock }],
    }).compile();

    controller = module.get<BookingsController>(BookingsController);
  });

  it('delegates book, findMyBookings, and cancel', async () => {
    expect(
      await controller.bookTickets(mockBooking.eventId, currentUser, {
        tickets: 2,
      }),
    ).toEqual(mockBooking);
    expect(bookingsServiceMock.bookTickets).toHaveBeenCalledWith(
      currentUser.id,
      mockBooking.eventId,
      2,
    );

    expect(
      await controller.getMyBookings(currentUser, { page: 1, limit: 10 }),
    ).toEqual(paginatedBookings);
    expect(bookingsServiceMock.findMyBookings).toHaveBeenCalledWith(
      currentUser.id,
      { page: 1, limit: 10 },
    );

    expect(
      await controller.cancelBooking(mockBooking.id, currentUser),
    ).toMatchObject({ status: BookingStatus.cancelled });
    expect(bookingsServiceMock.cancelBooking).toHaveBeenCalledWith(
      currentUser.id,
      mockBooking.id,
    );
  });
});
