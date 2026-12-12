import { BookingStatus, EventCategory } from '../../generated/prisma/enums.js';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
  deletedAt: Date | null;
}

export interface BookingResponse {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event?: BookingEventSummary;
}

export interface CancelBookingResponse extends BookingResponse {
  updatedSeatsAvailable: number;
}
