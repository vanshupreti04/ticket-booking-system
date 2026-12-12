export type Role = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';
export const CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre', 'other'];

export interface User { id: string; name: string; email: string; role: Role }

export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string; // ISO
  price: number;
  seatsAvailable: number;
}

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: Pick<TicketEvent, 'code' | 'name' | 'venue' | 'category' | 'eventDate'>;
}

export interface EventFilters {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  price: number;
  seatsAvailable?: number;
}
