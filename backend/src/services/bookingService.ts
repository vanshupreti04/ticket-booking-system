import { Database } from '../db/database';
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingView } from '../types';
import { calculateTotal } from '../utils/money';
import { MAX_TICKETS_PER_BOOKING } from '../constants';

export class BookingService {
  constructor(private readonly db: Database) {}

  /**
   * Books tickets. Seat reservation and booking insert happen in one transaction, and the
   * reservation is a single conditional UPDATE, so concurrent requests can never oversell.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<BookingView> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Tickets must be a whole number of at least 1');
    }

    if (tickets > MAX_TICKETS_PER_BOOKING) {
      throw new ValidationError(`You can book at most ${MAX_TICKETS_PER_BOOKING} tickets per booking`);
  }

    const bookingId = await this.db.transaction(async (tx) => {
      const events = new EventRepository(tx);
      const bookings = new BookingRepository(tx);

      const event = await events.reserveSeats(eventId, tickets);
      if (!event) throw await this.explainReservationFailure(events, eventId, tickets);

      const booking = await bookings.create({
        userId,
        eventId,
        tickets,
        unitPrice: event.price, // price frozen at booking time
        totalPrice: calculateTotal(event.price, tickets),
      });
      return booking.id;
    });

    return (await new BookingRepository(this.db).findViewById(bookingId))!;
  }

  listForUser(userId: string): Promise<BookingView[]> {
    return new BookingRepository(this.db).findByUser(userId);
  }

  /** Cancels a booking and returns its tickets to the event, atomically. */
  async cancel(userId: string, bookingId: string): Promise<BookingView> {
    await this.db.transaction(async (tx) => {
      const bookings = new BookingRepository(tx);
      const events = new EventRepository(tx);

      const booking = await bookings.findByIdForUpdate(bookingId); // row lock: no double-cancel race
      if (!booking) throw new NotFoundError('Booking not found');
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking has already been cancelled', 'ALREADY_CANCELLED');
      }
      if (booking.event.eventDate.getTime() <= Date.now()) {
        throw new ConflictError('This event has already started, so the booking can no longer be cancelled', 'EVENT_STARTED');
      }

      await bookings.markCancelled(bookingId);
      await events.addSeats(booking.eventId, booking.tickets);
    });

    return (await new BookingRepository(this.db).findViewById(bookingId))!;
  }

  /** Works out why a reservation was refused so the client gets a precise message. */
  private async explainReservationFailure(events: EventRepository, eventId: string, tickets: number): Promise<AppError> {
    const event = await events.findById(eventId);
    if (!event) return new NotFoundError('Event not found');
    if (event.eventDate.getTime() <= Date.now()) {
      return new ConflictError('This event has already started and can no longer be booked', 'EVENT_STARTED');
    }
    if (event.seatsAvailable === 0) return new ConflictError('This event is sold out', 'SOLD_OUT');
    return new ValidationError(
      `Only ${event.seatsAvailable} seat(s) available, but ${tickets} ticket(s) were requested`,
    );
  }
}
