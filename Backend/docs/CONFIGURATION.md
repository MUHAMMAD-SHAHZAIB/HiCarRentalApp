# Configuration Guide — HiCarRentalApp Backend

## 1. Centralized Configuration
`@nestjs/config` is registered globally in `AppModule` with:
- Typed namespace `appConfig` (`src/config/app.config.ts`)
- Joi schema validation (`src/config/env.validation.ts`)

## 2. Current Environment Variables (Phase 02-A)
| Variable | Default | Rules & Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `APP_NAME` | `HiCarRentalApp` | Non-empty application display name |
| `PORT` | `8000` | Valid port `1..65535` |
| `API_PREFIX` | `api` | Alphanumeric/`_`/`-` global prefix |
| `API_VERSION` | `1` | Alphanumeric URI version |
| `CORS_ORIGINS` | `http://localhost:3001` (dev/test) | Comma-separated `http://` or `https://` origins. **Required in production**; `*` is rejected. |
| `CORS_CREDENTIALS` | `false` | Strict boolean (`true` / `false`) |
| `SWAGGER_ENABLED` | `true` (dev/test) / `false` (prod) | Strict boolean (`true` / `false`) |
| `THROTTLE_TTL` | `60000` | Integer `>= 1000` ms |
| `THROTTLE_LIMIT` | `100` | Integer `>= 1` requests |

## 3. Future Integration Configuration (Optional Until Implemented)
- **PostgreSQL + Prisma (`7.10.1`):** `DATABASE_URL`
- **JWT Auth:** `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`
- **Redis & BullMQ:** `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- **Local Filesystem Storage:** `UPLOAD_STORAGE_DIR`
