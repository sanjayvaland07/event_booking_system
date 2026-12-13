import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  buildPaginatedResponse,
  type PaginatedResponse,
  type PaginationQueryDto,
  resolvePagination,
} from '../common/pagination/pagination.dto.js';
import { BookingStatus, EventCategory } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  BookingEventSummary,
  BookingResponse,
  CancelBookingResponse,
} from './interfaces/booking.interface.js';

interface BookingRawRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price: { toString(): string } | string | number;
  total_price: { toString(): string } | string | number;
  status: BookingStatus;
  booked_at: Date;
  cancelled_at: Date | null;
}

interface CancelBookingRawRow extends BookingRawRow {
  updated_seats_available: number;
}

interface BookingEventPrismaRow {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: { toString(): string } | number;
  seatsAvailable: number;
  deletedAt: Date | null;
}

/** Handles atomic ticket bookings, user booking history, and single-use owner cancellations. */
@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingResponse> {
    const rows = await this.prisma.$queryRaw<BookingRawRow[]>`
      WITH seat AS (
        UPDATE events
        SET seats_available = seats_available - ${tickets}, updated_at = now()
        WHERE id = ${eventId}::uuid
          AND deleted_at IS NULL
          AND starts_at > now()
          AND seats_available >= ${tickets}
        RETURNING id, ticket_price
      )
      INSERT INTO bookings (user_id, event_id, tickets, unit_price, total_price)
      SELECT ${userId}::uuid, id, ${tickets}, ticket_price, ticket_price * ${tickets}
      FROM seat
      RETURNING *
    `;

    if (rows.length === 0) {
      const event = await this.prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { id: true, startsAt: true, seatsAvailable: true },
      });

      if (!event) {
        throw new NotFoundException('Event not found');
      }
      if (event.startsAt <= new Date()) {
        throw new BadRequestException(
          'Cannot book tickets for an event that has already started',
        );
      }
      throw new BadRequestException(
        `Not enough seats available (only ${event.seatsAvailable} remaining)`,
      );
    }

    const row = rows[0];
    const event = await this.prisma.event.findFirst({
      where: { id: eventId },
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
    });

    return {
      ...this.mapRawBooking(row),
      ...(event ? { event: this.serializeEventSummary(event) } : {}),
    };
  }

  async findMyBookings(
    userId: string,
    query?: PaginationQueryDto,
  ): Promise<PaginatedResponse<BookingResponse>> {
    const where = { userId };
    const { page, limit, skip } = resolvePagination(query, 8);

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        orderBy: { bookedAt: 'desc' },
        skip,
        take: limit,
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
      }),
      this.prisma.booking.count({ where }),
    ]);

    return buildPaginatedResponse(
      bookings.map((booking) => ({
        id: booking.id,
        userId: booking.userId,
        eventId: booking.eventId,
        tickets: booking.tickets,
        unitPrice: Number(booking.unitPrice.toString()),
        totalPrice: Number(booking.totalPrice.toString()),
        status: booking.status,
        bookedAt: booking.bookedAt,
        cancelledAt: booking.cancelledAt,
        event: this.serializeEventSummary(booking.event),
      })),
      total,
      page,
      limit,
    );
  }

  async cancelBooking(
    userId: string,
    bookingId: string,
  ): Promise<CancelBookingResponse> {
    const rows = await this.prisma.$queryRaw<CancelBookingRawRow[]>`
      WITH cancelled AS (
        UPDATE bookings b
        SET status = 'cancelled', cancelled_at = now()
        FROM events e
        WHERE b.id = ${bookingId}::uuid
          AND b.user_id = ${userId}::uuid
          AND b.status = 'confirmed'
          AND e.id = b.event_id
          AND e.starts_at > now()
        RETURNING b.id, b.user_id, b.event_id, b.tickets, b.unit_price, b.total_price, b.status, b.booked_at, b.cancelled_at
      ),
      restored AS (
        UPDATE events e
        SET seats_available = e.seats_available + c.tickets, updated_at = now()
        FROM cancelled c
        WHERE e.id = c.event_id
        RETURNING e.seats_available
      )
      SELECT c.*, r.seats_available AS updated_seats_available
      FROM cancelled c
      JOIN restored r ON true
    `;

    if (rows.length === 0) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: { event: { select: { startsAt: true } } },
      });

      if (!booking) {
        throw new NotFoundException('Booking not found');
      }
      if (booking.userId !== userId) {
        throw new ForbiddenException('You can only cancel your own bookings');
      }
      if (booking.status === BookingStatus.cancelled) {
        throw new BadRequestException('Booking is already cancelled');
      }
      if (booking.event.startsAt <= new Date()) {
        throw new BadRequestException(
          'Cannot cancel a booking after the event has started',
        );
      }
      throw new BadRequestException('Unable to cancel booking');
    }

    const row = rows[0];
    return {
      ...this.mapRawBooking(row),
      updatedSeatsAvailable: row.updated_seats_available,
    };
  }

  private mapRawBooking(row: BookingRawRow): BookingResponse {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      unitPrice: Number(row.unit_price.toString()),
      totalPrice: Number(row.total_price.toString()),
      status: row.status,
      bookedAt: row.booked_at,
      cancelledAt: row.cancelled_at,
    };
  }

  private serializeEventSummary(
    event: BookingEventPrismaRow,
  ): BookingEventSummary {
    return {
      id: event.id,
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
      ticketPrice: Number(event.ticketPrice.toString()),
      seatsAvailable: event.seatsAvailable,
      deletedAt: event.deletedAt,
    };
  }
}
