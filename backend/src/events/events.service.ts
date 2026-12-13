import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  type PaginationQueryDto,
  resolvePagination,
} from '../common/pagination/pagination.dto.js';
import { EventCategory } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { SearchEventsDto } from './dto/search-events.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventResponse } from './interfaces/event.interface.js';

interface EventPrismaRow {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: { toString(): string } | number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

interface EventRawRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: Date;
  ticket_price: { toString(): string } | string | number;
  seats_available: number;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

/** Manages event creation, upcoming listing, filtering, updates, seat additions, and soft deletes. */
@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEventDto): Promise<EventResponse> {
    const eventCode = dto.eventCode.trim();
    const name = dto.name.trim();
    const venue = dto.venue.trim();

    await this.ensureUniqueEventCode(eventCode);

    const created = await this.prisma.event.create({
      data: {
        eventCode,
        name,
        venue,
        category: dto.category,
        startsAt: new Date(dto.startsAt),
        ticketPrice: dto.ticketPrice,
        seatsAvailable: dto.seatsAvailable,
      },
    });

    return this.serializeEvent(created);
  }

  async findAllUpcoming(
    query?: PaginationQueryDto,
  ): Promise<PaginatedResponse<EventResponse>> {
    const where = {
      deletedAt: null,
      startsAt: { gt: new Date() },
    };
    const { page, limit, skip } = resolvePagination(query, 9);

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { startsAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return buildPaginatedResponse(
      events.map((event) => this.serializeEvent(event)),
      total,
      page,
      limit,
    );
  }

  async searchUpcoming(
    query: SearchEventsDto,
  ): Promise<PaginatedResponse<EventResponse>> {
    const startsAtFilter: { gt: Date; gte?: Date; lte?: Date } = {
      gt: new Date(),
    };
    if (query.fromDate) {
      startsAtFilter.gte = new Date(query.fromDate);
    }
    if (query.toDate) {
      startsAtFilter.lte = new Date(query.toDate);
    }

    const priceFilter: { gte?: number; lte?: number } = {};
    if (query.minPrice !== undefined) {
      priceFilter.gte = query.minPrice;
    }
    if (query.maxPrice !== undefined) {
      priceFilter.lte = query.maxPrice;
    }

    const where: Record<string, unknown> = {
      deletedAt: null,
      startsAt: startsAtFilter,
    };

    if (query.name) {
      where.name = { contains: query.name.trim(), mode: 'insensitive' };
    }
    if (query.venue) {
      where.venue = { contains: query.venue.trim(), mode: 'insensitive' };
    }
    if (query.category) {
      where.category = query.category;
    }
    if (Object.keys(priceFilter).length > 0) {
      where.ticketPrice = priceFilter;
    }

    const { page, limit, skip } = resolvePagination(query, 9);

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        orderBy: { startsAt: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.event.count({ where }),
    ]);

    return buildPaginatedResponse(
      events.map((event) => this.serializeEvent(event)),
      total,
      page,
      limit,
    );
  }

  async update(id: string, dto: UpdateEventDto): Promise<EventResponse> {
    const existing = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    const data: Record<string, unknown> = {};

    if (dto.eventCode !== undefined) {
      const eventCode = dto.eventCode.trim();
      await this.ensureUniqueEventCode(eventCode, id);
      data.eventCode = eventCode;
    }
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
    }
    if (dto.venue !== undefined) {
      data.venue = dto.venue.trim();
    }
    if (dto.category !== undefined) {
      data.category = dto.category;
    }
    if (dto.startsAt !== undefined) {
      data.startsAt = new Date(dto.startsAt);
    }
    if (dto.ticketPrice !== undefined) {
      data.ticketPrice = dto.ticketPrice;
    }

    const updated = await this.prisma.event.update({
      where: { id },
      data,
    });

    return this.serializeEvent(updated);
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const now = new Date();
    const result = await this.prisma.event.updateMany({
      where: { id, deletedAt: null },
      data: {
        deletedAt: now,
        updatedAt: now,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Event not found');
    }

    return { deleted: true, id };
  }

  async addSeats(id: string, seats: number): Promise<EventResponse> {
    const rows = await this.prisma.$queryRaw<EventRawRow[]>`
      UPDATE events
      SET seats_available = seats_available + ${seats}, updated_at = now()
      WHERE id = ${id}::uuid AND deleted_at IS NULL
      RETURNING *
    `;

    if (rows.length === 0) {
      throw new NotFoundException('Event not found');
    }

    const row = rows[0];
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      startsAt: row.starts_at,
      ticketPrice: Number(row.ticket_price.toString()),
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at,
    };
  }

  private async ensureUniqueEventCode(
    eventCode: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate = await this.prisma.event.findFirst({
      where: {
        deletedAt: null,
        eventCode: { equals: eventCode, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        'An event with this event code already exists',
      );
    }
  }

  private serializeEvent(event: EventPrismaRow): EventResponse {
    return {
      id: event.id,
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
      ticketPrice: Number(event.ticketPrice.toString()),
      seatsAvailable: event.seatsAvailable,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      deletedAt: event.deletedAt,
    };
  }
}
