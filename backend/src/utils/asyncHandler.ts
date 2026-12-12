import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Forwards rejected promises from async handlers to Express' error middleware. */
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
