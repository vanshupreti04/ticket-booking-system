import dotenv from 'dotenv';

dotenv.config();

/** Central, typed application configuration read from environment variables. */
export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/ticketing',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  // Lower cost factor in tests keeps the suite fast; production uses a safe default.
  bcryptRounds: process.env.NODE_ENV === 'test' ? 4 : 10,
};
