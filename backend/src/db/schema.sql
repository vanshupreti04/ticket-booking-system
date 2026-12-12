-- Idempotent schema: safe to run on every start-up.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT           NOT NULL UNIQUE,
  name            TEXT           NOT NULL,
  venue           TEXT           NOT NULL,
  category        TEXT           NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre', 'other')),
  event_date      TIMESTAMPTZ    NOT NULL,
  price           NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  seats_available INTEGER        NOT NULL CHECK (seats_available >= 0),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events (event_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON events (category);

-- EventService blocks deleting an event while it has confirmed bookings;
-- cascade only removes already-cancelled booking history.
CREATE TABLE IF NOT EXISTS bookings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID           NOT NULL REFERENCES users (id),
  event_id     UUID           NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets      INTEGER        NOT NULL CHECK (tickets >= 1),
  unit_price   NUMERIC(10, 2) NOT NULL,  -- ticket price frozen at booking time
  total_price  NUMERIC(10, 2) NOT NULL,
  status       TEXT           NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  booked_at    TIMESTAMPTZ    NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booked_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id);
