import express, { Express } from 'express';
import fs from 'fs';
import path from 'path';

/**
 * Serves the built React app (for single-container deployments).
 * Any non-API GET falls back to index.html so client-side routes like /bookings work on refresh.
 * Does nothing when STATIC_DIR is not set, so local development is unchanged.
 */
export function mountFrontend(app: Express, dir: string | undefined): void {
  if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) return;
  app.use(express.static(dir));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dir, 'index.html')));
}
