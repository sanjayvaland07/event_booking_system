import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventCategory } from '../generated/prisma/enums.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

describe('EventsController', () => {
  let controller: EventsController;
  let eventsServiceMock: {
    create: ReturnType<typeof vi.fn>;
    findAllUpcoming: ReturnType<typeof vi.fn>;
    searchUpcoming: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    addSeats: ReturnType<typeof vi.fn>;
  };

  const mockEvent = {
    id: '11111111-1111-1111-1111-111111111111',
    eventCode: 'CONC-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: EventCategory.concert,
    startsAt: new Date('2027-01-15T18:00:00.000Z'),
    ticketPrice: 49.5,
    seatsAvailable: 100,
    createdAt: new Date('2026-12-12T10:00:00.000Z'),
    updatedAt: new Date('2026-12-12T10:00:00.000Z'),
    deletedAt: null,
  };

  const paginatedEvents = {
    items: [mockEvent],
    meta: {
      page: 1,
      limit: 9,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  beforeEach(async () => {
    eventsServiceMock = {
      create: vi.fn().mockResolvedValue(mockEvent),
      findAllUpcoming: vi.fn().mockResolvedValue(paginatedEvents),
      searchUpcoming: vi.fn().mockResolvedValue(paginatedEvents),
      update: vi.fn().mockResolvedValue(mockEvent),
      remove: vi.fn().mockResolvedValue({ deleted: true, id: mockEvent.id }),
      addSeats: vi.fn().mockResolvedValue({ ...mockEvent, seatsAvailable: 150 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [{ provide: EventsService, useValue: eventsServiceMock }],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  it('delegates create, list, search, update, remove, and addSeats', async () => {
    const createDto = {
      eventCode: 'CONC-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: EventCategory.concert,
      startsAt: '2027-01-15T18:00:00.000Z',
      ticketPrice: 49.5,
      seatsAvailable: 100,
    };

    expect(await controller.create(createDto)).toEqual(mockEvent);
    expect(await controller.findAllUpcoming({ page: 1, limit: 9 })).toEqual(
      paginatedEvents,
    );
    expect(
      await controller.search({ name: 'Rock', page: 1, limit: 9 }),
    ).toEqual(paginatedEvents);
    expect(
      await controller.update(mockEvent.id, { name: 'Rock Night Live' }),
    ).toEqual(mockEvent);
    expect(await controller.remove(mockEvent.id)).toEqual({
      deleted: true,
      id: mockEvent.id,
    });
    expect(await controller.addSeats(mockEvent.id, { seats: 50 })).toEqual({
      ...mockEvent,
      seatsAvailable: 150,
    });
  });
});
