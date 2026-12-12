import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { config } from './config';
import { AuthController } from './controllers/authController';
import { BookingController } from './controllers/bookingController';
import { EventController } from './controllers/eventController';
import { Database } from './db/database';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { buildRouter } from './routes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import { mountFrontend } from './staticFrontend';

/** Composition root: wires database -> services -> controllers -> routes. */
export function createApp(db: Database): Express {
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          // The UI loads Google Fonts; and the app is served over plain HTTP on a fresh EC2 box,
          // so the default "upgrade-insecure-requests" would break every asset request.
          'style-src': ["'self'", 'https:', "'unsafe-inline'"],
          'font-src': ["'self'", 'https:', 'data:'],
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use(cors({ origin: config.corsOrigin.split(',') }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  const eventService = new EventService(db);
  app.use(
    '/api',
    buildRouter({
      auth: new AuthController(new AuthService(db)),
      events: new EventController(eventService),
      bookings: new BookingController(new BookingService(db), eventService),
    }),
  );

  mountFrontend(app, process.env.STATIC_DIR);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}