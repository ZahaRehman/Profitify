# Crowvex API

Node.js + Express + PostgreSQL backend following strict architectural patterns.

## Architecture

**Routes → Controllers → Services → Repositories → Database**

- **Routes**: Define endpoints only
- **Controllers**: Handle HTTP concerns (req, res)
- **Services**: Business logic and transactions
- **Repositories**: Database access only
- **Middlewares**: Request processing
- **Validators**: Input validation with Zod

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. Start the server:
```bash
npm run dev    # Development with auto-reload
npm start      # Production
```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:3000/api-docs

## Project Structure

```
api/
├── src/
│   ├── routes/           # Route definitions
│   ├── controllers/      # HTTP handlers
│   ├── services/         # Business logic
│   ├── repositories/     # Database queries
│   ├── middlewares/      # Express middleware
│   ├── validators/       # Zod validation
│   ├── utils/            # Utilities (logger, async handler)
│   ├── errors/           # Custom error classes
│   ├── db/               # Database configuration
│   └── docs/             # API documentation
│       └── swagger/      # Swagger specs
├── logs/                 # Winston logs
├── .env                  # Environment variables
└── package.json
```

## Key Features

- Async error handling with asyncHandler utility
- Centralized error handling middleware
- Structured logging with Winston
- Zod validation
- Sequelize ORM with transaction support
- Swagger/OpenAPI documentation
- NeonDB (serverless PostgreSQL)

## Database

Using NeonDB (serverless PostgreSQL) with Sequelize ORM.

Connection pooling configured for optimal performance:
- Min connections: 0
- Max connections: 5
- SSL: Required

## Scheduled jobs (in-process)

The API can run **node-cron** schedules inside the same Node process (no separate Railway cron service or HTTP ping required).

Set `ENABLE_SCHEDULED_JOBS=true` to enable:

| Schedule | Job | Purpose |
|----------|-----|---------|
| Every 4 hours (UTC) | `pod_sync_4h` | Sync Printify/Printful order costs for subscribed merchants with an active POD connection (cooldown bypassed for automation). |
| Daily 02:00 (`SCHEDULE_TIMEZONE`, default UTC) | `nightly_reconciliation` | Shopify order backfill for the last 48 hours, POD sync, then per-store profit recalculation for the last 2 days (same family of logic as `POST /api/admin/jobs/recalculate-order-costs`). |

Each run writes a row to the `sync_logs` table (`job_name`, `status`, `summary`, timestamps).

**Multi-instance deployments:** jobs use Postgres **advisory locks** so only one replica executes a given job at a time. If the lock is not acquired, that run is skipped (logged).

**Manual trigger:** admins can still call `POST /api/admin/jobs/recalculate-order-costs` for on-demand recalculation.

Environment variables: see `.env.example` (`ENABLE_SCHEDULED_JOBS`, `SCHEDULE_TIMEZONE`).

## Code Style

- ES Modules only
- Kebab-case for files
- camelCase for variables/functions
- PascalCase for classes
- No console.log (use logger)
- Minimal comments

