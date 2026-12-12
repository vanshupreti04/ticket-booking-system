import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { NotFoundError, ValidationError } from '../errors/AppError';
import { idParamSchema } from '../validation/schemas';

/** Parses `req[source]` with a zod schema, replacing it with the cleaned value or failing with a 400. */
export function validate(schema: ZodTypeAny, source: 'body' | 'query' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const issues = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new ValidationError(issues[0]?.message ?? 'Invalid request', issues));
    }
    // `req.query` is a getter in Express 4/5 typings, so store parsed values on a dedicated property.
    (req as Request & { parsed?: unknown }).parsed = result.data;
    next();
  };
}

/** Typed accessor for what `validate` produced. */
export function parsed<T>(req: Request): T {
  return (req as Request & { parsed?: unknown }).parsed as T;
}

/** Malformed ids can never match a row, so answer 404 rather than leaking a DB error. */
export function validateIdParam(name = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!idParamSchema.safeParse(req.params[name]).success) return next(new NotFoundError('Resource not found'));
    next();
  };
}
