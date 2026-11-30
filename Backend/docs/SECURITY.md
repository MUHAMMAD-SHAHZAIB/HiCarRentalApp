# Security Architecture — HiCarRentalApp Backend

## 1. Active Security Controls (Phase 02-A)
- **Proxy Trust:** Express `trust proxy` is explicitly set to `false` so `X-Forwarded-*` headers are not blindly trusted without a configured reverse proxy.
- **Helmet:** HTTP security headers enabled globally (`contentSecurityPolicy` disabled only in non-production for Swagger UI, enforced in production).
- **CORS:** Restricted to explicit origins configured via `CORS_ORIGINS` (defaults to `http://localhost:3001` in development; **required** and wildcard-rejected in production). Non-browser clients without an `Origin` header are permitted, while unapproved browser origins are rejected cleanly without CORS headers. CORS is not treated as an authentication mechanism.
- **Rate Limiting:** Global `ThrottlerGuard` configured via `THROTTLE_TTL` (60000 ms) and `THROTTLE_LIMIT` (100 requests). `HealthController` uses `@SkipThrottle()` for reliable liveness probes.
- **Input Validation:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`, `enableImplicitConversion: false`). Rejected values are omitted from validation error responses. *Note: DTO validation does not replace authentication, authorization, tenant isolation, or business-rule validation.*
- **Safe Error Handling & Redaction:** `AllExceptionsFilter` strips query parameters from `path`, hides internal details on all 5xx errors in production (both unexpected errors and 5xx `HttpException`s), and uses `redactSensitiveFields()` in diagnostic log metadata. *Caveat: object-key redaction does not sanitize arbitrary free-form error strings or stack traces; never log full request bodies, credentials, or auth headers.*
- **Swagger Protection:** Disabled by default in production (`SWAGGER_ENABLED=false`) with `persistAuthorization: false` in production.

## 2. Planned Security Architecture (Deferred to Auth Phase)
- **Authentication:** Passport + JWT (`@nestjs/passport`, `@nestjs/jwt`, `passport-jwt`) with short-lived access tokens and rotated refresh tokens.
- **Password Hashing:** `argon2` (Argon2id) for all user credentials and refresh token hashes.
- **Authorization:** AuthGuard, Role-Based Access Control (RBAC), permission guards, and strict multi-tenant resource ownership checks.
