import { z } from 'zod';
import { EVENT_CATEGORIES } from '../types';
import { hasAtMostTwoDecimals } from '../utils/money';
import { MAX_TICKETS_PER_BOOKING } from '../constants';

const requiredString = (label: string, max = 200) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const wholeNumber = (label: string, min: number) =>
  z
    .number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a whole number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`);

const dateField = (label: string) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be an ISO date string` })
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} must be a valid date`)
    .transform((v) => new Date(v));

const priceField = z
  .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
  .min(0, 'Price cannot be negative')
  .max(1_000_000, 'Price is too large')
  .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places');

// ---------- Auth ----------
export const registerSchema = z.object({
  name: requiredString('Name', 100),
  email: requiredString('Email', 254).email('Email must be valid').transform((v) => v.toLowerCase()),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export const loginSchema = z.object({
  email: requiredString('Email', 254).transform((v) => v.toLowerCase()),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

// ---------- Events ----------
const eventShape = {
  code: requiredString('Event code', 40).transform((v) => v.toUpperCase()),
  name: requiredString('Name'),
  venue: requiredString('Venue'),
  category: z.enum(EVENT_CATEGORIES as [string, ...string[]], {
    errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  }),
  eventDate: dateField('Event date'),
  price: priceField,
};

export const createEventSchema = z.object({
  ...eventShape,
  seatsAvailable: wholeNumber('Seats available', 0),
});

/** PUT updates details only; seat counts change through book / cancel / add-seats. */
export const updateEventSchema = z
  .object(eventShape)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

export const idParamSchema = z.string().uuid('Invalid id');

// ---------- Booking ----------
export const bookTicketsSchema = z.object({
  tickets: wholeNumber('Tickets', 1).max(
    MAX_TICKETS_PER_BOOKING,
    `You can book at most ${MAX_TICKETS_PER_BOOKING} tickets per booking`,
  ),
});

export const addSeatsSchema = z.object({
  seats: wholeNumber('Seats', 1).max(100_000, 'Seats must be at most 100000'),
});

// ---------- Search ----------
const optionalText = z.string().trim().min(1).optional();
const optionalNumber = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v === '') return undefined;
    const n = Number(v);
    if (Number.isNaN(n) || n < 0) {
      ctx.addIssue({ code: 'custom', message: 'Price filters must be non-negative numbers' });
      return z.NEVER;
    }
    return n;
  });
const optionalDate = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v === '') return undefined;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Date filters must be valid dates' });
      return z.NEVER;
    }
    return d;
  });

export const searchEventsSchema = z
  .object({
    q: optionalText,
    name: optionalText,
    venue: optionalText,
    category: z
      .enum(EVENT_CATEGORIES as [string, ...string[]], {
        errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
      })
      .optional(),
    from: optionalDate,
    to: optionalDate,
    minPrice: optionalNumber,
    maxPrice: optionalNumber,
    includePast: z.enum(['true', 'false']).optional().transform((v) => v === 'true'),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, { message: '"from" must not be after "to"' })
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    message: '"minPrice" must not be greater than "maxPrice"',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
