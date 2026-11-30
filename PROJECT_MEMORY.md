# HiCarRentalApp — Project Memory

## 1. Project Overview & Tech Stack
- **Product:** Multi-tenant Car Rental & Fleet Management SaaS (`Owner Side`, `Driver Side`, `Website`, `Mobile App`)
- **Runtime & Package Manager:** Node.js `v24.16.0`, npm `11.13.0`
- **Frontend:** Next.js `16.4.6` (App Router, `src/`, `@/*` alias, Turbopack), React `19.3.0`, React DOM `19.3.0`, TypeScript `^5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack@4.3.3`), ESLint `^9` (`eslint-config-next@16.4.6`)
- **Frontend Libraries:** `shadcn@4.23.1` (initialized), `lucide-react@^1.84.0`, `@tanstack/react-query@^5.108.4`, `@tanstack/react-query-devtools@^5.108.4`, `zustand@^5.1.0`, `axios@^1.21.1`, `react-hook-form@^7.92.0`, `zod@^4.6.7`, `@hookform/resolvers@^7.0.9`, `recharts@^3.11.2`, `date-fns@^4.4.0`, `sonner@^2.0.8`, `next-themes@^0.4.6`, `tw-animate-css@^1.4.0`, `class-variance-authority@^0.7.1`, `@base-ui/react@^1.9.0`
- **Backend:** NestJS `12` (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/cli`), TypeScript `6` (ESM), `oxlint`, `vitest`, `supertest`
- **Databases & Infrastructure (Docker):**
  - PostgreSQL (`postgres:16-alpine` via `hicar_postgres` on port `5432`, DB `hicarrental`), Prisma `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`)
  - Redis (`redis:7-alpine` via `hicar_redis` on port `6379`, `ioredis`)
  - Initial file storage: Local filesystem (`UPLOAD_STORAGE_DIR`), no AWS S3 or external paid observability (`@nestjs/observe` removed).
- **Backend Libraries:**
  - *Auth & Security:* `@nestjs/passport`, `@nestjs/jwt`, `passport`, `passport-jwt`, `argon2`, `helmet`, `@nestjs/throttler`
  - *Config & Validation:* `@nestjs/config`, `class-validator`, `class-transformer`, `joi`
  - *API Docs:* `@nestjs/swagger`
  - *Queues & Real-time (Installed for upcoming phases):* `@nestjs/bullmq`, `bullmq`, `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`

## 2. Architecture & Configuration Rules
- **Workspace Layout:** Both apps live directly inside `Frontend/` and `Backend/` under `D:\Nest Js\HiCarRentalApp`.
- **Module System:** `Backend` uses ESM (`"type": "module"`, `.js` relative imports) and Modular Monolith architecture.
- **Ports & URLs:**
  - Frontend: `http://localhost:3001`
  - Backend API: `http://localhost:8000/api/v1`
  - Swagger Docs: `http://localhost:8000/docs` (enabled in dev, disabled by default in prod)
  - Health Liveness: `GET http://localhost:8000/api/v1/health` (`@SkipThrottle()`)
- **CORS & Proxy:** `trust proxy` explicitly `false`. `CORS_ORIGINS` defaults to `http://localhost:3001` in dev/test and is required (no `*`) in prod.
- **API & Error Contracts:** Global `ResponseInterceptor` (`{ success: true, statusCode, message, data, meta?, timestamp }`), `AllExceptionsFilter` (strips query params, hides 5xx details in prod, redacts sensitive log metadata via `redactSensitiveFields()`), and global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`, `enableImplicitConversion: false`).
- **Auth & Multi-Tenancy:**
  - `OWNER` registration creates a `Tenant` workspace and links `tenantId`. `DRIVER` registration uses marketplace role with `tenantId: null`.
  - Passwords hashed with `argon2`; OTPs stored in Redis (`600s` TTL); JWT Access (`15m`) + Refresh (`7d`) with DB rotation/revocation (`RefreshToken`).

## 3. Completed & Verified Tasks
| Date | Phase | Summary |
| :--- | :--- | :--- |
| 2026-11-29 | Phase 01 | Initialized Next.js 16.4.6 (`Frontend`) with shadcn/ui and libraries, and NestJS 12 (`Backend`) with Prisma 7.10.1 and required dependencies. Verified lint, type-check, builds, and startup. |
| 2026-11-29 | Phase 02-A | Implemented and hardened Backend Modular Monolith foundation: Joi-validated config, Helmet/CORS/Throttler, `ValidationPipe`, `AllExceptionsFilter`, `ResponseInterceptor`, `redactSensitiveFields()`, Swagger (`/docs`), Health (`/api/v1/health`), docs, and 26 unit + 8 E2E tests. |
| 2026-11-29 | Module 1 (Auth) | Started Docker PostgreSQL & Redis (`Backend/docker-compose.yml`), created Prisma schema & `init_auth` migration, connected `PrismaService` & `RedisService`, and implemented full Multi-Tenant Auth (`register`, `verify-otp`, `resend-otp`, `login`, `refresh`, `logout`, `forgot-password`, `reset-password`, `me`). Verified with 29 unit tests, 9 E2E tests, and live Swagger testing. |

## 4. Current / Next Tasks
- **Next:** Phase 02-B (Frontend Architecture & Auth UI Integration) or Backend Module 2 (Owner Car Listing) — awaiting user's choice.

## 5. Known Issues & Error Rollback Log
- _Resolved (Phase 01):_ `prisma` CLI initially installed as `8.0.0-rc.36`; aligned to stable `^7.10.1`.
- _Resolved (Phase 02-A):_ Removed `@nestjs/observe` placeholder wiring; `npm audit --omit=dev` shows 3 high transitive advisories in `prisma` CLI (`effect <=3.22.0` via `@prisma/config`, dev/CLI-only).
