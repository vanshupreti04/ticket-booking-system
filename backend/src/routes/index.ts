import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { BookingController } from '../controllers/bookingController';
import { EventController } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validate, validateIdParam } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addSeatsSchema,
  bookTicketsSchema,
  createEventSchema,
  loginSchema,
  registerSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validation/schemas';

export interface Controllers {
  auth: AuthController;
  events: EventController;
  bookings: BookingController;
}

/** Maps URLs to controllers and attaches the auth / validation middleware each route needs. */
export function buildRouter({ auth, events, bookings }: Controllers): Router {
  const router = Router();
  const id = validateIdParam('id');

  // --- Auth (public) ---
  router.post('/auth/register', validate(registerSchema), asyncHandler(auth.register));
  router.post('/auth/login', validate(loginSchema), asyncHandler(auth.login));
  router.get('/auth/me', authenticate, asyncHandler(auth.me));

  // --- Events (all protected) ---
  router.get('/events', authenticate, validate(searchEventsSchema, 'query'), asyncHandler(events.search));
  // NB: /search must be registered before /:id
  router.get('/events/search', authenticate, validate(searchEventsSchema, 'query'), asyncHandler(events.search));
  router.get('/events/:id', authenticate, id, asyncHandler(events.get));
  router.post('/events', authenticate, requireAdmin, validate(createEventSchema), asyncHandler(events.create));
  router.put('/events/:id', authenticate, requireAdmin, id, validate(updateEventSchema), asyncHandler(events.update));
  router.delete('/events/:id', authenticate, requireAdmin, id, asyncHandler(events.remove));

  // --- Bookings (protected) ---
  router.post('/events/:id/book', authenticate, id, validate(bookTicketsSchema), asyncHandler(bookings.book));
  router.post('/events/:id/add-seats', authenticate, requireAdmin, id, validate(addSeatsSchema), asyncHandler(bookings.addSeats));
  router.get('/bookings/me', authenticate, asyncHandler(bookings.mine));
  router.post('/bookings/:id/cancel', authenticate, id, asyncHandler(bookings.cancel));

  return router;
}
