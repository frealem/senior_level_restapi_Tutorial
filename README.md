# Shipments REST API (Next.js, TypeScript, Zod & Supabase)

This is the Shipments REST API I built in Next.js App Router with TypeScript, Zod, and PostgreSQL on Supabase.

When teams rush CRUD endpoints, they usually leave validation to the frontend, let retries create duplicate records, and return vague `500` errors when constraints fail. This setup puts the real rules in PostgreSQL, validates inputs at the boundary with Zod, handles idempotent retries cleanly, and returns predictable HTTP status codes.

---

## What's Inside

- `supabase/migrations/001_shipments.sql` — Table definition, status and weight checks, unique constraints, and a composite index for status filtering and pagination.
- `lib/validations/shipment.ts` — Zod schemas for query params, creates, and updates, plus inferred TypeScript types (`export type ... = z.infer<typeof ...>`).
- `app/api/shipments/route.ts` — Paginated `GET` list endpoint and idempotent `POST` creation endpoint (`201` on create, `200` on replay, `409` on duplicate `tracking_code` via Postgres `23505`).
- `app/api/shipments/[id]/route.ts` — UUID-checked `PATCH` and `DELETE` handlers (`400` on invalid UUID, `404` when missing, `200` on success).
- `scripts/verify-api.mjs` — Script to run the main checks against a local dev server.

---

## Setup

### 1. Environmental Variables

NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

### 2. Database

create table shipments (
  id uuid default gen_random_uuid() primary key,
  idempotency_key text unique,
  tracking_code text not null unique,
  destination text not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED')),
  weight_kg numeric(10, 2) not null check (weight_kg > 0),
  created_at timestamptz default now()
);

create index idx_shipments_status_created on shipments (status, created_at desc);

### 3. Install packages

npm install
