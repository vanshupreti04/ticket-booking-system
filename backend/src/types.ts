export type Role = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | 'other';
export type BookingStatus = 'confirmed' | 'cancelled';

export const EVENT_CATEGORIES: readonly EventCategory[] = ['concert', 'conference', 'sports', 'theatre', 'other'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  price: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

/** A booking joined with the event it belongs to (what clients see). */
export interface BookingView extends Booking {
  event: Pick<TicketEvent, 'code' | 'name' | 'venue' | 'category' | 'eventDate'>;
  /** True when the booking is confirmed and the event has not started yet. */
  canCancel: boolean;
}

export interface AuthUser {
  id: string;
  role: Role;
}
