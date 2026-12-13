import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import {
  type PaginatedResponse,
  PaginationQueryDto,
} from '../common/pagination/pagination.dto.js';
import { UserRole } from '../generated/prisma/enums.js';
import { AddSeatsDto } from './dto/add-seats.dto.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { SearchEventsDto } from './dto/search-events.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';
import type { EventResponse } from './interfaces/event.interface.js';

/** Exposes protected event listing, search, and admin management endpoints. */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  create(@Body() dto: CreateEventDto): Promise<EventResponse> {
    return this.eventsService.create(dto);
  }

  @Get()
  findAllUpcoming(
    @Query() query: PaginationQueryDto,
  ): Promise<PaginatedResponse<EventResponse>> {
    return this.eventsService.findAllUpcoming(query);
  }

  @Get('search')
  search(
    @Query() query: SearchEventsDto,
  ): Promise<PaginatedResponse<EventResponse>> {
    return this.eventsService.searchUpcoming(query);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<EventResponse> {
    return this.eventsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ deleted: boolean; id: string }> {
    return this.eventsService.remove(id);
  }

  @Post(':id/add-seats')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  addSeats(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddSeatsDto,
  ): Promise<EventResponse> {
    return this.eventsService.addSeats(id, dto.seats);
  }
}
