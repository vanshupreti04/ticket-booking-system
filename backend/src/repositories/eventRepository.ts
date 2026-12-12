import { Queryable } from '../db/database';
import { EventCategory, TicketEvent } from '../types';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../validation/schemas';

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  event_date: Date;
  price: string; // NUMERIC arrives as a string from pg
  seats_available: number;
  created_at: Date;
  updated_at: Date;
}

const toEvent = (r: EventRow): TicketEvent => ({
  id: r.id,
  code: r.code,
  name: r.name,
  venue: r.venue,
  category: r.category,
  eventDate: r.event_date,
  price: Number(r.price),
  seatsAvailable: r.seats_available,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Escapes % and _ so user input is matched literally inside ILIKE. */
const escapeLike = (v: string) => v.replace(/[\\%_]/g, (c) => `\\${c}`);

export class EventRepository {
  constructor(private readonly db: Queryable) {}

  async create(input: CreateEventInput): Promise<TicketEvent> {
    const { rows } = await this.db.query<EventRow>(
      `INSERT INTO events (code, name, venue, category, event_date, price, seats_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [input.code, input.name, input.venue, input.category, input.eventDate, input.price, input.seatsAvailable],
    );
    return toEvent(rows[0]);
  }

  async findById(id: string): Promise<TicketEvent | null> {
    const { rows } = await this.db.query<EventRow>(`SELECT * FROM events WHERE id = $1`, [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async findByCode(code: string): Promise<TicketEvent | null> {
    const { rows } = await this.db.query<EventRow>(`SELECT * FROM events WHERE code = $1`, [code]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  /** Dynamic partial update; only the provided fields change. */
  async update(id: string, changes: UpdateEventInput): Promise<TicketEvent | null> {
    const columns: Record<string, string> = {
      code: 'code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      eventDate: 'event_date',
      price: 'price',
    };
    const sets: string[] = [];
    const params: unknown[] = [id];
    for (const [key, column] of Object.entries(columns)) {
      const value = (changes as Record<string, unknown>)[key];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }
    const { rows } = await this.db.query<EventRow>(
      `UPDATE events SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING *`,
      params,
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query(`DELETE FROM events WHERE id = $1`, [id]);
    return (rowCount ?? 0) > 0;
  }

  /** Builds a parameterised WHERE clause from the optional filters. */
  async search(filters: Partial<SearchEventsInput> = {}): Promise<TicketEvent[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace('?', `$${params.length}`));
    };

    if (!filters.includePast) where.push('event_date > now()');
    if (filters.q) {
      const like = `%${escapeLike(filters.q)}%`;
      params.push(like);
      const p = `$${params.length}`;
      where.push(`(name ILIKE ${p} OR venue ILIKE ${p} OR code ILIKE ${p})`);
    }
    if (filters.name) add('name ILIKE ?', `%${escapeLike(filters.name)}%`);
    if (filters.venue) add('venue ILIKE ?', `%${escapeLike(filters.venue)}%`);
    if (filters.category) add('category = ?', filters.category);
    if (filters.from) add('event_date >= ?', filters.from);
    if (filters.to) add('event_date <= ?', filters.to);
    if (filters.minPrice !== undefined) add('price >= ?', filters.minPrice);
    if (filters.maxPrice !== undefined) add('price <= ?', filters.maxPrice);

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await this.db.query<EventRow>(
      `SELECT * FROM events ${clause} ORDER BY event_date ASC, name ASC`,
      params,
    );
    return rows.map(toEvent);
  }

  /**
   * Atomically takes `tickets` seats if the event has not started and enough seats remain.
   * A single conditional UPDATE means concurrent bookings can never oversell.
   * Returns null when the conditions are not met.
   */
  async reserveSeats(id: string, tickets: number): Promise<TicketEvent | null> {
    const { rows } = await this.db.query<EventRow>(
      `UPDATE events SET seats_available = seats_available - $2, updated_at = now()
       WHERE id = $1 AND event_date > now() AND seats_available >= $2 RETURNING *`,
      [id, tickets],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  /** Adds seats to the pool (admin top-up or cancellation refund). */
  async addSeats(id: string, seats: number): Promise<TicketEvent | null> {
    const { rows } = await this.db.query<EventRow>(
      `UPDATE events SET seats_available = seats_available + $2, updated_at = now() WHERE id = $1 RETURNING *`,
      [id, seats],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }
}
