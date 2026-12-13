export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'festival',
  'workshop',
  'exhibition',
  'other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventPayload {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: string;
  ticketPrice?: number;
}

export interface SearchEventsParams {
  name?: string;
  venue?: string;
  category?: string;
  fromDate?: string;
  toDate?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  limit?: number;
}
