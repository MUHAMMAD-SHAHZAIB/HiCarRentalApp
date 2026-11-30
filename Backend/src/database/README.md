# Database Boundary (`src/database/`)

Reserved for PostgreSQL + Prisma (`7.10.1`) integration:
- `prisma`: `7.10.1`
- `@prisma/client`: `7.10.1`
- `@prisma/adapter-pg`: `7.10.1`
- `pg`: `^8.23.1`

## Future Responsibilities
- Prisma integration and `PrismaService` lifecycle management
- PostgreSQL connection management
- Database migrations and seeding
- Transaction management
- Tenant-aware persistence strategy (`tenantId` isolation)

In **Phase 02-A**, no `PrismaService` or live PostgreSQL connection is instantiated.
