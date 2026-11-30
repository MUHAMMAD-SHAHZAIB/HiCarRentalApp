# HiCarRentalApp — Backend API

Modular Monolith backend for the HiCarRentalApp Multi-Tenant Car Rental & Fleet Management SaaS, built with NestJS 12, TypeScript 6 (ESM), and Node.js 24.

## Current Phase
- **Phase 02-A:** Backend Architecture, Security Hardening & Foundation (Completed)

## Tech Stack
- **Framework:** NestJS `12` (`@nestjs/platform-express`), TypeScript `6` (ESM), Node.js `24`
- **Validation & Config:** `@nestjs/config`, `joi`, `class-validator`, `class-transformer`
- **Security:** `helmet`, `@nestjs/throttler`, strict environment-based CORS
- **API Docs:** `@nestjs/swagger`
- **Testing & Quality:** `vitest`, `supertest`, `oxlint`, `prettier`
- **Installed for Upcoming Phases:** Prisma `7.10.1` (`@prisma/adapter-pg`, `pg`), Passport/JWT, `argon2`, `ioredis`, `bullmq`, `socket.io`

## Implemented vs Planned
- **Implemented (Phase 02-A):** Modular folder structure, centralized Joi-validated config, Helmet/CORS/Throttler, global `ValidationPipe`, `AllExceptionsFilter`, `ResponseInterceptor`, `redactSensitiveFields()`, URI versioning (`/api/v1`), Swagger (`/docs`), and liveness endpoint (`GET /api/v1/health`).
- **Planned (Phase 03+):** PostgreSQL/Prisma schema & migrations, multi-tenant isolation, JWT/Argon2 auth & RBAC, business modules, local filesystem storage, Redis, BullMQ, and Socket.IO integrations.

## Installation & Environment
```bash
npm install
cp .env.example .env
```
- **Backend URL:** `http://localhost:8000`
- **Swagger Docs URL:** `http://localhost:8000/docs`
- **Health Check URL:** `http://localhost:8000/api/v1/health`

## Commands
```bash
npm run start:dev   # Start development server with watch mode
npm run build       # Build TypeScript output to dist/
npm run lint        # Run oxlint (--type-aware)
npm run type-check  # Type-check without emitting (tsc --noEmit)
npm run test        # Run unit tests (Vitest)
npm run test:cov    # Run unit tests with coverage
npm run test:e2e    # Run HTTP integration/E2E tests (Vitest + Supertest)
```

## Documentation
See [`docs/`](./docs/) for detailed guides:
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [API_STANDARDS.md](./docs/API_STANDARDS.md)
- [CODING_STANDARDS.md](./docs/CODING_STANDARDS.md)
- [CONFIGURATION.md](./docs/CONFIGURATION.md)
- [SECURITY.md](./docs/SECURITY.md)
- [DEVELOPMENT_PLAN.md](./docs/DEVELOPMENT_PLAN.md)

## Known Limitations
- No database, Redis, local upload adapter, or authentication providers are connected in Phase 02-A.
- `GET /api/v1/health` reports application liveness only; database readiness will be added in the database phase.
