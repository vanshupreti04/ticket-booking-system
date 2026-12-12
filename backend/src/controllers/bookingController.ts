import { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { parsed } from '../middleware/validate';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';

export class BookingController {
  constructor(
    private readonly bookings: BookingService,
    private readonly events: EventService,
  ) {}

  book = async (req: Request, res: Response) => {
    const { tickets } = parsed<{ tickets: number }>(req);
    const booking = await this.bookings.book(currentUser(req).id, req.params.id, tickets);
    res.status(201).json({ booking });
  };

  addSeats = async (req: Request, res: Response) => {
    const { seats } = parsed<{ seats: number }>(req);
    res.json({ event: await this.events.addSeats(req.params.id, seats) });
  };

  mine = async (req: Request, res: Response) => {
    const bookings = await this.bookings.listForUser(currentUser(req).id);
    res.json({ bookings, count: bookings.length });
  };

  cancel = async (req: Request, res: Response) => {
    res.json({ booking: await this.bookings.cancel(currentUser(req).id, req.params.id) });
  };
}
