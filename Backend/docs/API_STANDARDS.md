# API Standards — HiCarRentalApp

## 1. REST & URI Versioning
All REST endpoints use the global prefix `api` and URI-based versioning (`v1`):
```text
/api/v1/<resource>
```

## 2. Standard Success Response
Handled globally by `ResponseInterceptor`:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": {},
  "timestamp": "2026-11-29T00:00:00.000Z"
}
```
- `null` and `undefined` handler returns are normalized to `data: null`.
- Wrapping is skipped for `@SkipResponseWrap()`, HTTP `204`, `3xx` redirects, `StreamableFile`, `Buffer`, `headersSent`, and already-wrapped responses (validated against the full envelope shape).

## 3. Paginated Response Contract
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Request successful",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "timestamp": "2026-11-29T00:00:00.000Z"
}
```

## 4. Standard Error Response
Handled globally by `AllExceptionsFilter`:
```json
{
  "success": false,
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": [
    {
      "field": "name",
      "message": "Name is required"
    }
  ],
  "timestamp": "2026-11-29T00:00:00.000Z",
  "path": "/api/v1/example"
}
```
- Mapped HTTP codes resolve to semantic codes (`BAD_REQUEST`, `UNAUTHORIZED`, `NOT_FOUND`, `TOO_MANY_REQUESTS`, etc.); unmapped codes resolve to `HTTP_<statusCode>`.
- Query strings are stripped from `path`.
- All 5xx errors return generic `"Internal server error"` in production.
