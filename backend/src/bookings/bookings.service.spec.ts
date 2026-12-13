import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingStatus, EventCategory } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let prismaMock: {
    $queryRaw: ReturnType<typeof vi.fn>;
    event: {
      findFirst: ReturnType<typeof vi.fn>;
    };
    booking: {
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const userId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const otherUserId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const eventId = '11111111-1111-1111-1111-111111111111';
  const bookingId = '99999999-9999-9999-9999-999999999999';
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const now = new Date('2026-12-12T10:00:00.000Z');

  beforeEach(async () => {
    prismaMock = {
      $queryRaw: vi.fn(),
      event: {
        findFirst: vi.fn(),
      },
      booking: {
        findMany: vi.fn(),
        count: vi.fn(),
        findUnique: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  describe('bookTickets', () => {
    it('atomically reserves seats and creates booking with total_price snapshot', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        {
          id: bookingId,
          user_id: userId,
          event_id: eventId,
          tickets: 2,
          unit_price: '50.00',
          total_price: '100.00',
          status: BookingStatus.confirmed,
          booked_at: now,
          cancelled_at: null,
        },
      ]);
      prismaMock.event.findFirst.mockResolvedValue({
        id: eventId,
        eventCode: 'CONC-001',
        name: 'Rock Night',
        venue: 'City Arena',
        category: EventCategory.concert,
        startsAt: futureDate,
        ticketPrice: { toString: () => '50.00' },
        seatsAvailable: 98,
        deletedAt: null,
      });

      const result = await service.bookTickets(userId, eventId, 2);

      expect(result).toMatchObject({
        id: bookingId,
        userId,
        eventId,
        tickets: 2,
        unitPrice: 50,
        totalPrice: 100,
        status: BookingStatus.confirmed,
        event: {
          id: eventId,
          eventCode: 'CONC-001',
          name: 'Rock Night',
          seatsAvailable: 98,
        },
      });
    });

    it('throws NotFoundException if event does not exist or was deleted', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.event.findFirst.mockResolvedValue(null);

      await expect(service.bookTickets(userId, eventId, 2)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws BadRequestException if event already started', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.event.findFirst.mockResolvedValue({
        id: eventId,
        startsAt: pastDate,
        seatsAvailable: 50,
      });

      await expect(service.bookTickets(userId, eventId, 2)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException if not enough seats are available', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.event.findFirst.mockResolvedValue({
        id: eventId,
        startsAt: futureDate,
        seatsAvailable: 1,
      });

      await expect(service.bookTickets(userId, eventId, 2)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findMyBookings', () => {
    it('returns paginated user bookings including deleted-event details', async () => {
      prismaMock.booking.findMany.mockResolvedValue([
        {
          id: bookingId,
          userId,
          eventId,
          tickets: 2,
          unitPrice: { toString: () => '50.00' },
          totalPrice: { toString: () => '100.00' },
          status: BookingStatus.confirmed,
          bookedAt: now,
          cancelledAt: null,
          event: {
            id: eventId,
            eventCode: 'CONC-001',
            name: 'Removed Show',
            venue: 'City Arena',
            category: EventCategory.concert,
            startsAt: futureDate,
            ticketPrice: { toString: () => '50.00' },
            seatsAvailable: 10,
            deletedAt: now,
          },
        },
      ]);
      prismaMock.booking.count.mockResolvedValue(9);

      const result = await service.findMyBookings(userId, { page: 2, limit: 5 });

      expect(prismaMock.booking.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { bookedAt: 'desc' },
        skip: 5,
        take: 5,
        include: {
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              venue: true,
              category: true,
              startsAt: true,
              ticketPrice: true,
              seatsAvailable: true,
              deletedAt: true,
            },
          },
        },
      });
      expect(result.items[0].totalPrice).toBe(100);
      expect(result.items[0].event?.deletedAt).toEqual(now);
      expect(result.meta).toEqual({
        page: 2,
        limit: 5,
        total: 9,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });
  });

  describe('cancelBooking', () => {
    it('cancels confirmed booking and restores seats', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        {
          id: bookingId,
          user_id: userId,
          event_id: eventId,
          tickets: 2,
          unit_price: '50.00',
          total_price: '100.00',
          status: BookingStatus.cancelled,
          booked_at: now,
          cancelled_at: now,
          updated_seats_available: 100,
        },
      ]);

      const result = await service.cancelBooking(userId, bookingId);

      expect(result).toMatchObject({
        id: bookingId,
        status: BookingStatus.cancelled,
        updatedSeatsAvailable: 100,
      });
    });

    it('throws NotFoundException when booking does not exist', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.booking.findUnique.mockResolvedValue(null);

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ForbiddenException when another user tries to cancel', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.booking.findUnique.mockResolvedValue({
        id: bookingId,
        userId: otherUserId,
        status: BookingStatus.confirmed,
        event: { startsAt: futureDate },
      });

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws BadRequestException when booking is already cancelled', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.booking.findUnique.mockResolvedValue({
        id: bookingId,
        userId,
        status: BookingStatus.cancelled,
        event: { startsAt: futureDate },
      });

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException when event has already started', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);
      prismaMock.booking.findUnique.mockResolvedValue({
        id: bookingId,
        userId,
        status: BookingStatus.confirmed,
        event: { startsAt: pastDate },
      });

      await expect(service.cancelBooking(userId, bookingId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
