import { Request, Response } from 'express';
import { parsed } from '../middleware/validate';
import { EventService } from '../services/eventService';
import { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../validation/schemas';

export class EventController {
  constructor(private readonly service: EventService) {}

  create = async (req: Request, res: Response) => {
    res.status(201).json({ event: await this.service.create(parsed<CreateEventInput>(req)) });
  };

  /** Used by both GET /events and GET /events/search (no filters = all upcoming events). */
  search = async (req: Request, res: Response) => {
    const events = await this.service.list(parsed<SearchEventsInput>(req));
    res.json({ events, count: events.length });
  };

  get = async (req: Request, res: Response) => {
    res.json({ event: await this.service.getById(req.params.id) });
  };

  update = async (req: Request, res: Response) => {
    res.json({ event: await this.service.update(req.params.id, parsed<UpdateEventInput>(req)) });
  };

  remove = async (req: Request, res: Response) => {
    await this.service.remove(req.params.id);
    res.status(204).send();
  };
}
