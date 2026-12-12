import { Database } from '../db/database';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { TicketEvent } from '../types';
import { isUniqueViolation } from '../utils/pgErrors';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../validation/schemas';

const codeTaken = (code: string) => new ConflictError(`Event code "${code}" is already in use`, 'EVENT_CODE_TAKEN');

export class EventService {
  private readonly events: EventRepository;
  private readonly bookings: BookingRepository;

  constructor(db: Database) {
    this.events = new EventRepository(db);
    this.bookings = new BookingRepository(db);
  }

  async create(input: CreateEventInput): Promise<TicketEvent> {
    if (input.eventDate.getTime() <= Date.now()) {
      throw new ValidationError('Event date must be in the future');
    }
    if (await this.events.findByCode(input.code)) throw codeTaken(input.code);
    try {
      return await this.events.create(input);
    } catch (error) {
      if (isUniqueViolation(error)) throw codeTaken(input.code); // lost a race with another admin
      throw error;
    }
  }

  /** Lists upcoming events, optionally filtered. With no filters this is "all upcoming events". */
  list(filters: Partial<SearchEventsInput> = {}): Promise<TicketEvent[]> {
    return this.events.search(filters);
  }

  async getById(id: string): Promise<TicketEvent> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  async update(id: string, changes: UpdateEventInput): Promise<TicketEvent> {
    if (changes.code) {
      const existing = await this.events.findByCode(changes.code);
      if (existing && existing.id !== id) throw codeTaken(changes.code);
    }
    try {
      const updated = await this.events.update(id, changes);
      if (!updated) throw new NotFoundError('Event not found');
      return updated;
    } catch (error) {
      if (isUniqueViolation(error) && changes.code) throw codeTaken(changes.code);
      throw error;
    }
  }

  /**
   * Design decision: an event with confirmed bookings cannot be deleted, otherwise customers
   * would silently lose tickets they paid for. Cancel/refund those bookings first.
   * Events with no confirmed bookings are removed together with their cancelled booking history.
   */
  async remove(id: string): Promise<void> {
    await this.getById(id);
    const confirmed = await this.bookings.countConfirmedForEvent(id);
    if (confirmed > 0) {
      throw new ConflictError(
        `Cannot delete an event with ${confirmed} confirmed booking(s). Cancel them first.`,
        'EVENT_HAS_BOOKINGS',
      );
    }
    await this.events.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<TicketEvent> {
    const updated = await this.events.addSeats(id, seats);
    if (!updated) throw new NotFoundError('Event not found');
    return updated;
  }
}
