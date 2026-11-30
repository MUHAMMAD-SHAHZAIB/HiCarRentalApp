# Coding Standards — HiCarRentalApp Backend

1. **Strict TypeScript & ESM:**
   - `strict: true` is enforced; avoid unnecessary `any`.
   - `"type": "module"` with `moduleResolution: "nodenext"` — all relative imports must include `.js` extensions.
2. **Separation of Concerns:**
   - Keep controllers thin (routing, DTO binding, Swagger decorators only).
   - Place business logic inside injectable services.
   - Keep cross-cutting utilities in `src/common/`.
3. **Dependency Hygiene:**
   - Avoid circular dependencies between modules.
   - Avoid premature generic repository layers without concrete need.
   - Preserve Oxlint (`npm run lint`), Vitest (`npm run test`), and Prettier (`npm run format`).
4. **Logging Conventions:**
   - Use NestJS `Logger` with class/context names (`new Logger(ClassName.name)`).
   - Log startup endpoints, unexpected 5xx errors, and future integration failures.
   - Never log passwords, JWTs, `Authorization` headers, cookies, API keys, or sensitive PII. Use `redactSensitiveFields()` when logging structured metadata.
