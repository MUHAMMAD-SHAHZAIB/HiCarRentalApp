# Backend Architecture — HiCarRentalApp

## 1. Architectural Style
HiCarRentalApp uses a **Modular Monolith Architecture** built on NestJS 12 (TypeScript 6, ESM, Node.js 24). All business capabilities live as isolated feature modules inside `src/modules/` and deploy as a single backend service. Microservices are intentionally avoided at this stage.

## 2. Folder Structure
- `src/config/` — Centralized, Joi-validated, typed configuration (`appConfig`, `envValidationSchema`, `setupSwagger`).
- `src/common/` — Shared cross-cutting building blocks:
  - `constants/` — Standard HTTP error codes (`resolveHttpErrorCode`) and metadata keys
  - `decorators/` — Route/controller decorators (`@SkipResponseWrap()`)
  - `exceptions/` — Reserved for domain-specific exceptions when justified
  - `filters/` — Global exception filter (`AllExceptionsFilter`)
  - `guards/` — Reserved for future auth/RBAC/tenant/ownership guards
  - `interceptors/` — Global response wrapper (`ResponseInterceptor`)
  - `interfaces/` — Shared API response and pagination contracts
  - `middleware/` — Reserved for future request/tenant middleware
  - `pipes/` — Global `ValidationPipe` factory (`createGlobalValidationPipe`)
  - `types/` — Shared TypeScript utility types
  - `utils/` — Pure helpers (`redactSensitiveFields`)
- `src/database/` — Future Prisma 7.10.1 + `@prisma/adapter-pg` integration boundary (no live DB connection in Phase 02-A).
- `src/infrastructure/` — Future infrastructure adapters (local filesystem storage, Redis, BullMQ, local logging).
- `src/modules/` — Feature modules (`health/` implemented; business modules deferred until Figma & requirements review).
- `prisma/` — Future Prisma schema and migrations.
- `docs/` — Architecture, API, coding, configuration, security, and roadmap documentation.

## 3. Application Bootstrap & Request Lifecycle
`src/main.ts` creates the NestJS application without external observability dependencies and delegates setup to `configureApp()` in `src/app.bootstrap.ts`.

```text
Client
  → Security Middleware (trust proxy disabled, Helmet, CORS allowlist)
  → Guards (ThrottlerGuard; @SkipThrottle() on /health; future Auth, RBAC, Tenant Guards)
  → Interceptors (Pre-handler)
  → Validation Pipes (Global ValidationPipe: whitelist, forbidNonWhitelisted, transform, no implicit conversion)
  → Controller (HTTP routing & Swagger metadata)
  → Service (Business logic)
  → Data Access (Future PrismaService)
  → Interceptors (ResponseInterceptor standardizing JSON envelopes)
  → Client (or AllExceptionsFilter on error)
```

## 4. Liveness vs Readiness (Health Module)
- **Liveness (`GET /api/v1/health`):** Implemented in Phase 02-A. Confirms the NestJS HTTP process is alive and returns `{ name, status: 'ok', timestamp, uptime }` without requiring PostgreSQL, Redis, or external services. Exempted from global rate limiting via `@SkipThrottle()` so orchestrator probes are not throttled.
- **Readiness (Planned):** Will verify PostgreSQL and Redis connectivity once those integrations are implemented.

## 5. Future SaaS Multi-Tenancy Architecture (Design Only — Not Implemented)
HiCarRentalApp will support multiple car rental companies with strict tenant isolation:
- **Tenant Identification:** Resolve `tenantId` from authenticated JWT claims (and validated tenant context/subdomain where applicable), never blindly trusting unauthenticated client headers.
- **Tenant-Aware Authentication:** Bind user sessions, access tokens, and refresh tokens to tenant membership.
- **Tenant-Level Authorization:** Enforce role and permission checks scoped to the active tenant.
- **Tenant-Scoped Database Queries & Isolation:** Every tenant-owned table includes `tenantId`; all queries and mutations must filter by `tenantId` to prevent cross-tenant data leakage.
- **Tenant-Aware File Storage:** Partition local filesystem uploads (e.g., `uploads/<tenantId>/...`) and enforce tenant ownership before serving files.
- **Tenant-Aware Caching & Background Jobs:** Prefix Redis cache keys with `tenant:<tenantId>:` and include `tenantId` in BullMQ job payloads.
- **Tenant-Aware Logging & Audit Trails:** Include `tenantId` and correlation IDs in structured audit logs for sensitive operations (bookings, payments, role changes).
- **Subscription & Plan Management:** Future plan/quota enforcement (fleet size, active users, feature flags) evaluated at the service/guard layer.
