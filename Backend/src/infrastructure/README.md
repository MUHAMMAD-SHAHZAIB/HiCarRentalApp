# Infrastructure Boundary (`src/infrastructure/`)

Reserved for self-hosted / local-first infrastructure adapters (not connected in Phase 02-A):

- **Local Filesystem Storage:** Initial file storage for vehicle images, insurance documents, and rental agreements (partitioned by tenant).
- **Redis (`ioredis`):** Caching, ephemeral state, and distributed rate limiting when needed.
- **BullMQ (`@nestjs/bullmq`, `bullmq`):** Background job processing (notifications, report generation, scheduled tasks, payment reminders).
- **Local Logging Infrastructure:** Structured local logging built on NestJS `Logger`.
- **External Adapters:** Only added when explicitly approved.
