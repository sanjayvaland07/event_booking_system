-- Users constraints and case-insensitive unique email index
ALTER TABLE "users"
  ADD CONSTRAINT "users_name_not_blank_chk" CHECK (btrim("name") <> '');

CREATE UNIQUE INDEX IF NOT EXISTS "users_email_uq"
  ON "users" (lower("email"));

-- Events constraints and partial indexes for active events
ALTER TABLE "events"
  ADD CONSTRAINT "events_code_trimmed_chk" CHECK ("event_code" <> '' AND "event_code" = btrim("event_code")),
  ADD CONSTRAINT "events_name_not_blank_chk" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "events_venue_not_blank_chk" CHECK (btrim("venue") <> ''),
  ADD CONSTRAINT "events_ticket_price_chk" CHECK ("ticket_price" >= 0),
  ADD CONSTRAINT "events_seats_available_chk" CHECK ("seats_available" >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS "events_code_uq"
  ON "events" (upper("event_code"))
  WHERE "deleted_at" IS NULL;

CREATE INDEX IF NOT EXISTS "events_upcoming_idx"
  ON "events" ("starts_at")
  WHERE "deleted_at" IS NULL;

-- Bookings business-rule check constraints
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_tickets_chk" CHECK ("tickets" >= 1),
  ADD CONSTRAINT "bookings_unit_price_chk" CHECK ("unit_price" >= 0),
  ADD CONSTRAINT "bookings_total_price_chk" CHECK ("total_price" = "unit_price" * "tickets"),
  ADD CONSTRAINT "bookings_cancelled_at_chk" CHECK (("status" = 'cancelled') = ("cancelled_at" IS NOT NULL));
