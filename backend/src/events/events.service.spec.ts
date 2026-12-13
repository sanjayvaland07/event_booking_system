import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventCategory } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from './events.service.js';

describe('EventsService', () => {
  let service: EventsService;
  let prismaMock: {
    event: {
      findFirst: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    $queryRaw: ReturnType<typeof vi.fn>;
  };

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const now = new Date('2026-12-12T10:00:00.000Z');

  const makeEventRow = (overrides: Record<string, unknown> = {}) => ({
    id: '11111111-1111-1111-1111-111111111111',
    eventCode: 'CONC-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: EventCategory.concert,
    startsAt: futureDate,
    ticketPrice: { toString: () => '49.50' },
    seatsAvailable: 100,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  });

  beforeEach(async () => {
    prismaMock = {
      event: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      $queryRaw: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  describe('create', () => {
    it('trims eventCode/name/venue and creates an event when code is unique', async () => {
      prismaMock.event.findFirst.mockResolvedValue(null);
      prismaMock.event.create.mockResolvedValue(makeEventRow());

      const result = await service.create({
        eventCode: '  CONC-001  ',
        name: '  Rock Night ',
        venue: ' City Arena ',
        category: EventCategory.concert,
        startsAt: futureDate.toISOString(),
        ticketPrice: 49.5,
        seatsAvailable: 100,
      });

      expect(prismaMock.event.findFirst).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          eventCode: { equals: 'CONC-001', mode: 'insensitive' },
        },
        select: { id: true },
      });
      expect(prismaMock.event.create).toHaveBeenCalledWith({
        data: {
          eventCode: 'CONC-001',
          name: 'Rock Night',
          venue: 'City Arena',
          category: EventCategory.concert,
          startsAt: new Date(futureDate.toISOString()),
          ticketPrice: 49.5,
          seatsAvailable: 100,
        },
      });
      expect(result.ticketPrice).toBe(49.5);
    });

    it('throws ConflictException when active event shares the same code ignoring case', async () => {
      prismaMock.event.findFirst.mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
      });

      await expect(
        service.create({
          eventCode: 'conc-001',
          name: 'Duplicate Event',
          venue: 'Main Hall',
          category: EventCategory.concert,
          startsAt: futureDate.toISOString(),
          ticketPrice: 25,
          seatsAvailable: 10,
        }),
      ).rejects.toThrow(ConflictException);
      expect(prismaMock.event.create).not.toHaveBeenCalled();
    });
  });

  describe('findAllUpcoming', () => {
    it('returns paginated non-deleted upcoming events ordered by startsAt ascending', async () => {
      prismaMock.event.findMany.mockResolvedValue([makeEventRow()]);
      prismaMock.event.count.mockResolvedValue(15);

      const results = await service.findAllUpcoming({ page: 2, limit: 5 });

      expect(prismaMock.event.findMany).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          startsAt: { gt: expect.any(Date) },
        },
        orderBy: { startsAt: 'asc' },
        skip: 5,
        take: 5,
      });
      expect(results.items).toHaveLength(1);
      expect(results.items[0].eventCode).toBe('CONC-001');
      expect(results.meta).toEqual({
        page: 2,
        limit: 5,
        total: 15,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      });
    });
  });

  describe('searchUpcoming', () => {
    it('applies optional filters and pagination metadata', async () => {
      prismaMock.event.findMany.mockResolvedValue([makeEventRow()]);
      prismaMock.event.count.mockResolvedValue(1);
      const fromDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const toDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      const results = await service.searchUpcoming({
        name: 'Rock',
        venue: 'Arena',
        category: EventCategory.concert,
        fromDate,
        toDate,
        minPrice: 20,
        maxPrice: 100,
        page: 1,
        limit: 9,
      });

      expect(prismaMock.event.findMany).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          name: { contains: 'Rock', mode: 'insensitive' },
          venue: { contains: 'Arena', mode: 'insensitive' },
          category: EventCategory.concert,
          startsAt: {
            gt: expect.any(Date),
            gte: new Date(fromDate),
            lte: new Date(toDate),
          },
          ticketPrice: {
            gte: 20,
            lte: 100,
          },
        },
        orderBy: { startsAt: 'asc' },
        skip: 0,
        take: 9,
      });
      expect(results.items).toHaveLength(1);
      expect(results.meta).toEqual({
        page: 1,
        limit: 9,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });
  });

  describe('update', () => {
    it('updates event details without overwriting seatsAvailable', async () => {
      prismaMock.event.findFirst
        .mockResolvedValueOnce({ id: '11111111-1111-1111-1111-111111111111' })
        .mockResolvedValueOnce(null);
      prismaMock.event.update.mockResolvedValue(
        makeEventRow({ name: 'Updated Rock Night', ticketPrice: { toString: () => '59.00' } }),
      );

      const result = await service.update('11111111-1111-1111-1111-111111111111', {
        eventCode: 'CONC-002',
        name: ' Updated Rock Night ',
        ticketPrice: 59,
      });

      const updateArg = prismaMock.event.update.mock.calls[0][0];
      expect(updateArg.data).not.toHaveProperty('seatsAvailable');
      expect(updateArg.data.name).toBe('Updated Rock Night');
      expect(result.ticketPrice).toBe(59);
    });

    it('throws NotFoundException when event does not exist or is soft-deleted', async () => {
      prismaMock.event.findFirst.mockResolvedValue(null);

      await expect(
        service.update('11111111-1111-1111-1111-111111111111', { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws ConflictException when updating to another active event code', async () => {
      prismaMock.event.findFirst
        .mockResolvedValueOnce({ id: '11111111-1111-1111-1111-111111111111' })
        .mockResolvedValueOnce({ id: '22222222-2222-2222-2222-222222222222' });

      await expect(
        service.update('11111111-1111-1111-1111-111111111111', {
          eventCode: 'TAKEN-001',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('soft-deletes an active event by setting deletedAt', async () => {
      prismaMock.event.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.remove('11111111-1111-1111-1111-111111111111');

      expect(prismaMock.event.updateMany).toHaveBeenCalledWith({
        where: {
          id: '11111111-1111-1111-1111-111111111111',
          deletedAt: null,
        },
        data: {
          deletedAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
      });
      expect(result).toEqual({
        deleted: true,
        id: '11111111-1111-1111-1111-111111111111',
      });
    });

    it('throws NotFoundException if event is missing or already deleted', async () => {
      prismaMock.event.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.remove('11111111-1111-1111-1111-111111111111'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('addSeats', () => {
    it('increments seats_available and returns updated event', async () => {
      prismaMock.$queryRaw.mockResolvedValue([
        {
          id: '11111111-1111-1111-1111-111111111111',
          event_code: 'CONC-001',
          name: 'Rock Night',
          venue: 'City Arena',
          category: EventCategory.concert,
          starts_at: futureDate,
          ticket_price: '49.50',
          seats_available: 150,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        },
      ]);

      const result = await service.addSeats('11111111-1111-1111-1111-111111111111', 50);

      expect(result.seatsAvailable).toBe(150);
      expect(result.ticketPrice).toBe(49.5);
    });

    it('throws NotFoundException when adding seats to missing or deleted event', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);

      await expect(
        service.addSeats('11111111-1111-1111-1111-111111111111', 50),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
