import { EventCategory } from '../../generated/prisma/enums.js';

export interface EventResponse {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}
