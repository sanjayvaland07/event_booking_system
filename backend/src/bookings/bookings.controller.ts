import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/auth.interface.js';
import {
  type PaginatedResponse,
  PaginationQueryDto,
} from '../common/pagination/pagination.dto.js';
import { BookingsService } from './bookings.service.js';
import { BookTicketsDto } from './dto/book-tickets.dto.js';
import type {
  BookingResponse,
  CancelBookingResponse,
} from './interfaces/booking.interface.js';

/** Exposes protected ticket booking, personal booking history, and cancellation endpoints. */
@Controller()
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  bookTickets(
    @Param('id', ParseUUIDPipe) eventId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BookTicketsDto,
  ): Promise<BookingResponse> {
    return this.bookingsService.bookTickets(user.id, eventId, dto.tickets);
  }

  @Get('bookings/me')
  getMyBookings(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResponse<BookingResponse>> {
    return this.bookingsService.findMyBookings(user.id, query);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelBooking(
    @Param('id', ParseUUIDPipe) bookingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CancelBookingResponse> {
    return this.bookingsService.cancelBooking(user.id, bookingId);
  }
}
