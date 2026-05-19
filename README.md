# Prowider — Mini Lead Distribution System

A production-grade full-stack lead management platform built with **Next.js 14**, **PostgreSQL**, and **Prisma**.

## Live Demo

> Deploy to Vercel and paste your URL here.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Real-time**: Server-Sent Events (SSE)
- **Styling**: Custom CSS

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL instance (local or hosted: Neon, Supabase, Railway)

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd prowider
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your DATABASE_URL
```

### 3. Run Migrations & Seed
```bash
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Start Dev Server
```bash
npm run dev
# Open http://localhost:3000
```

### 5. Deploy to Vercel
```bash
vercel --prod
# Set DATABASE_URL in Vercel env vars
# Then: npx prisma migrate deploy
```

## Pages

| Route | Purpose |
|-------|---------|
| `/` | Home — system overview |
| `/request-service` | Customer enquiry form |
| `/dashboard` | Real-time provider dashboard |
| `/test-tools` | Webhook & concurrency testing |

## Architecture

### Allocation Algorithm

Each lead is assigned to **exactly 3 providers**:

1. Apply mandatory rules (Service 1→P1, Service 2→P5, Service 3→P1+P4)
2. Filter mandatory providers by available quota
3. Calculate remaining slots = 3 − mandatory_count
4. Get eligible pool providers (not yet assigned, quota available)
5. Apply round-robin using `AllocationState.lastIndex` from DB
6. Persist updated index — survives server restarts
7. Write `LeadAssignment` rows and increment `leadsReceived` atomically

### Concurrency Handling

All allocation runs in a **Serializable PostgreSQL transaction**:

```typescript
await prisma.$transaction(async (tx) => {
  // read quota → assign → write — fully atomic
}, { isolationLevel: 'Serializable' })
```

Serializable isolation prevents phantom reads: two concurrent transactions cannot both see a provider as available and both assign to it. DB-level unique constraints on `Lead(phone, serviceId)` and `LeadAssignment(leadId, providerId)` provide a second layer of safety.

### Webhook Idempotency

```
POST /api/webhook { idempotencyKey, action: "reset_quota" }
```

1. Look up key in `WebhookIdempotency` table
2. If found → return immediately, no side effects
3. If not found → begin transaction:
   - INSERT key (unique; concurrent calls hit constraint and return idempotent)
   - Reset all providers to quota=10, leadsReceived=0
   - Reset AllocationState indices to 0

Calling 100 times with the same key = exactly one reset.

### Real-Time Updates

Server-Sent Events at `/api/events`. On lead creation, `broadcastLeadUpdate()` pushes to all connected dashboard clients. Dashboard highlights new rows with a fade animation and re-fetches data.

## Database Schema

```
Lead           [phone + serviceId UNIQUE]
LeadAssignment [leadId + providerId UNIQUE]
AllocationState [serviceId UNIQUE] -- round-robin index per service
WebhookIdempotency [idempotencyKey UNIQUE] -- idempotency store
```

## API Reference

**POST /api/leads** — Create lead + trigger assignment  
**GET /api/providers** — All providers with assigned leads  
**GET /api/events** — SSE stream for real-time updates  
**POST /api/webhook** — Idempotent quota reset  
