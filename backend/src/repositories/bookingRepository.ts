import { Queryable } from '../db/database';
import { Booking, BookingStatus, BookingView, EventCategory } from '../types';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price: string;
  total_price: string;
  status: BookingStatus;
  booked_at: Date;
  cancelled_at: Date | null;
}

interface BookingJoinRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_date: Date;
}

const toBooking = (r: BookingRow): Booking => ({
  id: r.id,
  userId: r.user_id,
  eventId: r.event_id,
  tickets: r.tickets,
  unitPrice: Number(r.unit_price),
  totalPrice: Number(r.total_price),
  status: r.status,
  bookedAt: r.booked_at,
  cancelledAt: r.cancelled_at,
});

const toView = (r: BookingJoinRow, now = new Date()): BookingView => ({
  ...toBooking(r),
  event: {
    code: r.event_code,
    name: r.event_name,
    venue: r.event_venue,
    category: r.event_category,
    eventDate: r.event_date,
  },
  canCancel: r.status === 'confirmed' && r.event_date.getTime() > now.getTime(),
});

const JOIN_SELECT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.event_date AS event_date
  FROM bookings b JOIN events e ON e.id = b.event_id`;

export class BookingRepository {
  constructor(private readonly db: Queryable) {}

  async create(data: {
    userId: string;
    eventId: string;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
  }): Promise<Booking> {
    const { rows } = await this.db.query<BookingRow>(
      `INSERT INTO bookings (user_id, event_id, tickets, unit_price, total_price)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [data.userId, data.eventId, data.tickets, data.unitPrice, data.totalPrice],
    );
    return toBooking(rows[0]);
  }

  /** Loads a booking (with its event) and locks the booking row for the rest of the transaction. */
  async findByIdForUpdate(id: string): Promise<BookingView | null> {
    const { rows } = await this.db.query<BookingJoinRow>(`${JOIN_SELECT} WHERE b.id = $1 FOR UPDATE OF b`, [id]);
    return rows[0] ? toView(rows[0]) : null;
  }

  async findViewById(id: string): Promise<BookingView | null> {
    const { rows } = await this.db.query<BookingJoinRow>(`${JOIN_SELECT} WHERE b.id = $1`, [id]);
    return rows[0] ? toView(rows[0]) : null;
  }

  async findByUser(userId: string): Promise<BookingView[]> {
    const { rows } = await this.db.query<BookingJoinRow>(
      `${JOIN_SELECT} WHERE b.user_id = $1 ORDER BY b.booked_at DESC`,
      [userId],
    );
    return rows.map((r) => toView(r));
  }

  async markCancelled(id: string): Promise<void> {
    await this.db.query(`UPDATE bookings SET status = 'cancelled', cancelled_at = now() WHERE id = $1`, [id]);
  }

  async countConfirmedForEvent(eventId: string): Promise<number> {
    const { rows } = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return Number(rows[0].count);
  }
}
