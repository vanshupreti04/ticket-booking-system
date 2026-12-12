import {
  addSeatsSchema,
  bookTicketsSchema,
  createEventSchema,
  registerSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../../src/validation/schemas';

const validEvent = {
  code: 'abc-1',
  name: 'Show',
  venue: 'Hall',
  category: 'concert',
  eventDate: '2030-01-01T10:00:00Z',
  price: 10,
  seatsAvailable: 5,
};

describe('validation schemas', () => {
  describe('bookTicketsSchema', () => {
    it.each([[1], [2], [10]])('accepts %p', (tickets) => {
      expect(bookTicketsSchema.safeParse({ tickets }).success).toBe(true);
    });
    it.each([[0], [-1], [1.5], ['2'], [null], [undefined], [11], [50]])('rejects %p', (tickets) => {
      expect(bookTicketsSchema.safeParse({ tickets }).success).toBe(false);
    });
  });

  describe('addSeatsSchema', () => {
    it('accepts positive whole numbers only', () => {
      expect(addSeatsSchema.safeParse({ seats: 50 }).success).toBe(true);
      expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
      expect(addSeatsSchema.safeParse({ seats: 2.5 }).success).toBe(false);
    });
  });

  describe('createEventSchema', () => {
    it('normalises the code to upper case and parses the date', () => {
      const parsed = createEventSchema.parse(validEvent);
      expect(parsed.code).toBe('ABC-1');
      expect(parsed.eventDate).toBeInstanceOf(Date);
    });
    it('rejects bad category, negative price, 3-decimal price and negative seats', () => {
      expect(createEventSchema.safeParse({ ...validEvent, category: 'party' }).success).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, price: -1 }).success).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, price: 1.234 }).success).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, seatsAvailable: -1 }).success).toBe(false);
      expect(createEventSchema.safeParse({ ...validEvent, eventDate: 'not-a-date' }).success).toBe(false);
    });
  });

  describe('updateEventSchema', () => {
    it('requires at least one field', () => {
      expect(updateEventSchema.safeParse({}).success).toBe(false);
      expect(updateEventSchema.safeParse({ name: 'New' }).success).toBe(true);
    });
  });

  describe('registerSchema', () => {
    it('lower-cases the email and enforces password length', () => {
      expect(registerSchema.parse({ name: 'A', email: 'A@B.com', password: 'longenough' }).email).toBe('a@b.com');
      expect(registerSchema.safeParse({ name: 'A', email: 'a@b.com', password: 'short' }).success).toBe(false);
      expect(registerSchema.safeParse({ name: 'A', email: 'nope', password: 'longenough' }).success).toBe(false);
    });
  });

  describe('searchEventsSchema', () => {
    it('parses numeric and date filters from query strings', () => {
      const r = searchEventsSchema.parse({ minPrice: '10', maxPrice: '50', from: '2030-01-01', includePast: 'true' });
      expect(r.minPrice).toBe(10);
      expect(r.from).toBeInstanceOf(Date);
      expect(r.includePast).toBe(true);
    });
    it('rejects inverted ranges and bad values', () => {
      expect(searchEventsSchema.safeParse({ minPrice: '50', maxPrice: '10' }).success).toBe(false);
      expect(searchEventsSchema.safeParse({ from: '2030-02-01', to: '2030-01-01' }).success).toBe(false);
      expect(searchEventsSchema.safeParse({ minPrice: 'abc' }).success).toBe(false);
      expect(searchEventsSchema.safeParse({ from: 'abc' }).success).toBe(false);
      expect(searchEventsSchema.safeParse({ category: 'party' }).success).toBe(false);
    });
  });
});
